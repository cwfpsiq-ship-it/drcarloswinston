import type { Reuniao, SegmentoTranscricao } from '../types';

function formatarTempo(segundos: number): string {
  const m = Math.floor(segundos / 60);
  const s = Math.floor(segundos % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function montarTranscricaoComNomes(
  segmentos: SegmentoTranscricao[],
  mapaFalantes: Record<string, string>
): string {
  return segmentos
    .map((seg) => {
      const nome = mapaFalantes[seg.speaker] || seg.speaker;
      return `[${formatarTempo(seg.inicio)}] ${nome}: ${seg.texto}`;
    })
    .join('\n');
}

const PROMPT_SISTEMA = `Você é um secretário executivo experiente, especialista em redigir atas de reunião formais em português do Brasil.
Receberá a transcrição de uma reunião com marcação de quem falou e deve produzir uma ata clara, fiel e bem estruturada em Markdown.

Regras:
- Escreva APENAS a ata em Markdown, sem comentários antes ou depois.
- Seja fiel ao que foi dito; não invente decisões ou encaminhamentos que não aparecem na transcrição.
- Se a transcrição tiver erros óbvios de reconhecimento de voz, corrija com bom senso.
- Use tom formal e impessoal, típico de atas.

Estrutura obrigatória da ata:
# Ata de Reunião — {título}

**Data:** {data}
**Participantes:** {lista de participantes}

## Pauta
(liste os assuntos tratados, inferidos da conversa)

## Discussões
(resuma as discussões por tópico, citando os participantes relevantes pelo nome)

## Decisões
(liste objetivamente as decisões tomadas; se não houver, escreva "Nenhuma decisão formal registrada.")

## Encaminhamentos
(tabela Markdown com colunas: Ação | Responsável | Prazo — use "—" quando não informado; se não houver, escreva "Nenhum encaminhamento registrado.")`;

// Gera a ata em streaming (SSE da DeepSeek → chunks de texto).
// Streaming é essencial no Netlify: a função começa a responder logo,
// escapando do timeout de requisições síncronas.
export async function* gerarAtaStream(
  reuniao: Reuniao,
  transcricaoComNomes: string
): AsyncGenerator<string> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new Error(
      'DEEPSEEK_API_KEY não configurada. Preencha a variável de ambiente (veja o README).'
    );
  }

  const dataFormatada = new Date(`${reuniao.data}T12:00:00`).toLocaleDateString(
    'pt-BR',
    { day: '2-digit', month: 'long', year: 'numeric' }
  );

  const promptUsuario = `Título da reunião: ${reuniao.titulo}
Data: ${dataFormatada}
Participantes: ${reuniao.participantes.join(', ')}

Transcrição (com horário e nome de quem falou):
---
${transcricaoComNomes}
---

Redija a ata desta reunião.`;

  const resp = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: PROMPT_SISTEMA },
        { role: 'user', content: promptUsuario },
      ],
      temperature: 0.3,
      max_tokens: 4000,
      stream: true,
    }),
  });
  if (!resp.ok || !resp.body) {
    const corpo = await resp.text();
    throw new Error(`DeepSeek retornou ${resp.status}: ${corpo.slice(0, 500)}`);
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let pendente = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    pendente += decoder.decode(value, { stream: true });
    const linhas = pendente.split('\n');
    pendente = linhas.pop() ?? '';
    for (const linha of linhas) {
      const l = linha.trim();
      if (!l.startsWith('data:')) continue;
      const payload = l.slice(5).trim();
      if (payload === '[DONE]') return;
      try {
        const json = JSON.parse(payload);
        const delta = json.choices?.[0]?.delta?.content;
        if (delta) yield delta as string;
      } catch {
        // linha SSE parcial/keep-alive — ignora
      }
    }
  }
}
