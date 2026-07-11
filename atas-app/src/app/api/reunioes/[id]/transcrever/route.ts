import { NextRequest, NextResponse } from 'next/server';
import {
  atualizarReuniao,
  criarUrlDownloadAudio,
  obterReuniao,
  salvarTranscricao,
} from '@/lib/db';
import { obterProvedorStt } from '@/lib/stt';

export const dynamic = 'force-dynamic';

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  try {
    const reuniao = await obterReuniao(id);
    if (!reuniao) {
      return NextResponse.json({ erro: 'Reunião não encontrada.' }, { status: 404 });
    }
    if (!reuniao.audio_path) {
      return NextResponse.json(
        { erro: 'A reunião ainda não tem áudio. Grave ou envie um arquivo antes.' },
        { status: 400 }
      );
    }
    if (reuniao.status === 'transcrevendo') {
      return NextResponse.json(
        { erro: 'Transcrição já em andamento.' },
        { status: 409 }
      );
    }

    const provedor = obterProvedorStt(); // valida configuração antes de mudar status
    // URL válida por 4h — tempo de sobra para a fila da API de transcrição
    const audioUrl = await criarUrlDownloadAudio(reuniao.audio_path, 4 * 3600);

    await atualizarReuniao(id, { status: 'transcrevendo', erro_msg: null });
    try {
      const resultado = await provedor.transcrever(audioUrl);

      if (resultado.modo === 'aguardando_webhook') {
        await atualizarReuniao(id, { stt_request_id: resultado.requestId });
        return NextResponse.json(
          { ok: true, status: 'transcrevendo', modo: 'webhook' },
          { status: 202 }
        );
      }

      await salvarTranscricao(id, resultado.segmentos, provedor.nome);
      await atualizarReuniao(id, {
        status: 'transcrita',
        erro_msg: null,
        ...(resultado.duracaoSegundos && !reuniao.duracao_segundos
          ? { duracao_segundos: resultado.duracaoSegundos }
          : {}),
      });
      return NextResponse.json({ ok: true, status: 'transcrita' });
    } catch (e) {
      await atualizarReuniao(id, {
        status: 'erro',
        erro_msg: e instanceof Error ? e.message : String(e),
      });
      throw e;
    }
  } catch (e) {
    return NextResponse.json(
      { erro: e instanceof Error ? e.message : String(e) },
      { status: 502 }
    );
  }
}
