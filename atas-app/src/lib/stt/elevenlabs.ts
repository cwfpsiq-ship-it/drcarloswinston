import type { SegmentoTranscricao } from '../types';
import type { ResultadoStt } from './index';

interface PalavraScribe {
  text: string;
  start?: number;
  end?: number;
  type: 'word' | 'spacing' | 'audio_event';
  speaker_id?: string;
}

interface RespostaScribe {
  language_code?: string;
  text: string;
  words?: PalavraScribe[];
}

// Junta as palavras do Scribe em segmentos contínuos por falante.
function palavrasParaSegmentos(palavras: PalavraScribe[]): SegmentoTranscricao[] {
  const segmentos: SegmentoTranscricao[] = [];
  let atual: SegmentoTranscricao | null = null;
  for (const p of palavras) {
    if (p.type === 'audio_event') continue;
    const falante = p.speaker_id ?? 'speaker_0';
    if (!atual || atual.speaker !== falante) {
      if (atual) segmentos.push(atual);
      atual = {
        speaker: falante,
        inicio: p.start ?? (atual ? atual.fim : 0),
        fim: p.end ?? p.start ?? 0,
        texto: p.text,
      };
    } else {
      atual.texto += p.text;
      if (p.end !== undefined) atual.fim = p.end;
    }
  }
  if (atual) segmentos.push(atual);
  return segmentos
    .map((s) => ({ ...s, texto: s.texto.trim() }))
    .filter((s) => s.texto.length > 0);
}

export async function transcreverElevenLabs(
  audio: Buffer,
  mimeType: string
): Promise<ResultadoStt> {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(audio)], { type: mimeType }), 'audio');
  form.append('model_id', 'scribe_v1');
  form.append('diarize', 'true');
  form.append('tag_audio_events', 'false');

  const resp = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY! },
    body: form,
  });
  if (!resp.ok) {
    const corpo = await resp.text();
    throw new Error(`ElevenLabs retornou ${resp.status}: ${corpo.slice(0, 500)}`);
  }
  const dados = (await resp.json()) as RespostaScribe;

  const palavras = dados.words ?? [];
  const segmentos =
    palavras.length > 0
      ? palavrasParaSegmentos(palavras)
      : [{ speaker: 'speaker_0', inicio: 0, fim: 0, texto: dados.text }];
  const ultimoFim = palavras.length
    ? Math.max(...palavras.map((p) => p.end ?? 0))
    : null;
  return { segmentos, duracaoSegundos: ultimoFim };
}
