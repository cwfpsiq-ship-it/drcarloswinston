import { NextRequest, NextResponse } from 'next/server';
import {
  atualizarReuniao,
  obterAta,
  obterReuniao,
  obterTranscricao,
  salvarAta,
} from '@/lib/db';
import { gerarAtaStream, montarTranscricaoComNomes } from '@/lib/llm/deepseek';

export const dynamic = 'force-dynamic';

// Gera (ou regenera) a ata via LLM, transmitindo o texto em streaming para o
// navegador e salvando o resultado completo no fim.
export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  try {
    const [reuniao, transcricao] = await Promise.all([
      obterReuniao(id),
      obterTranscricao(id),
    ]);
    if (!reuniao || !transcricao || transcricao.segmentos.length === 0) {
      return NextResponse.json(
        { erro: 'A reunião precisa estar transcrita antes de gerar a ata.' },
        { status: 400 }
      );
    }

    const texto = montarTranscricaoComNomes(
      transcricao.segmentos,
      transcricao.mapa_falantes
    );
    const gerador = gerarAtaStream(reuniao, texto);

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let completo = '';
        try {
          for await (const trecho of gerador) {
            completo += trecho;
            controller.enqueue(encoder.encode(trecho));
          }
          if (!completo.trim()) {
            throw new Error('A DeepSeek não retornou conteúdo.');
          }
          await salvarAta(id, completo.trim());
          await atualizarReuniao(id, { status: 'ata_gerada', erro_msg: null });
          controller.close();
        } catch (e) {
          controller.error(e);
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (e) {
    return NextResponse.json(
      { erro: e instanceof Error ? e.message : String(e) },
      { status: 502 }
    );
  }
}

// Salva edições manuais da ata
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  try {
    if (!(await obterAta(id))) {
      return NextResponse.json({ erro: 'Ata não encontrada.' }, { status: 404 });
    }
    const corpo = await req.json();
    const conteudo = String(corpo.conteudo_md || '');
    if (!conteudo.trim()) {
      return NextResponse.json({ erro: 'Conteúdo vazio.' }, { status: 400 });
    }
    await salvarAta(id, conteudo, true);
    return NextResponse.json(await obterAta(id));
  } catch (e) {
    return NextResponse.json(
      { erro: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}
