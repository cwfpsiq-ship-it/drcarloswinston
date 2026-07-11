import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  atualizarReuniao,
  obterReuniaoPorRequestId,
  salvarTranscricao,
} from '@/lib/db';
import { scribeParaResultado, TranscricaoScribe } from '@/lib/stt/elevenlabs';

export const dynamic = 'force-dynamic';

// Valida o header ElevenLabs-Signature: "t=<timestamp>,v0=<hmac_sha256>"
function assinaturaValida(corpo: string, header: string | null, segredo: string): boolean {
  if (!header) return false;
  const partes = Object.fromEntries(
    header.split(',').map((p) => p.split('=') as [string, string])
  );
  const t = partes['t'];
  const v0 = partes['v0'];
  if (!t || !v0) return false;
  // rejeita eventos com mais de 30 min (replay)
  if (Math.abs(Date.now() / 1000 - Number(t)) > 30 * 60) return false;
  const esperado = crypto
    .createHmac('sha256', segredo)
    .update(`${t}.${corpo}`)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(v0), Buffer.from(esperado));
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const corpo = await req.text();

  const segredo = process.env.ELEVENLABS_WEBHOOK_SECRET;
  if (segredo) {
    const header =
      req.headers.get('elevenlabs-signature') ?? req.headers.get('xi-signature');
    if (!assinaturaValida(corpo, header, segredo)) {
      return NextResponse.json({ erro: 'Assinatura inválida.' }, { status: 401 });
    }
  }

  let evento: Record<string, unknown>;
  try {
    evento = JSON.parse(corpo);
  } catch {
    return NextResponse.json({ erro: 'JSON inválido.' }, { status: 400 });
  }

  // Formato do evento: { type: "speech_to_text_transcription", data: { request_id, transcription } }
  const data = (evento.data ?? evento) as Record<string, unknown>;
  const requestId = String(data.request_id ?? '');
  const transcricao = (data.transcription ?? null) as TranscricaoScribe | null;

  if (!requestId) {
    return NextResponse.json({ erro: 'Evento sem request_id.' }, { status: 400 });
  }

  const reuniao = await obterReuniaoPorRequestId(requestId);
  if (!reuniao) {
    // Evento de outra origem/reunião já excluída — confirma para não re-enviar
    return NextResponse.json({ ok: true, ignorado: true });
  }

  if (!transcricao) {
    await atualizarReuniao(reuniao.id, {
      status: 'erro',
      erro_msg: 'A ElevenLabs sinalizou falha na transcrição. Tente novamente.',
      stt_request_id: null,
    });
    return NextResponse.json({ ok: true });
  }

  const resultado = scribeParaResultado(transcricao);
  await salvarTranscricao(reuniao.id, resultado.segmentos, 'elevenlabs');
  await atualizarReuniao(reuniao.id, {
    status: 'transcrita',
    erro_msg: null,
    stt_request_id: null,
    ...(resultado.duracaoSegundos && !reuniao.duracao_segundos
      ? { duracao_segundos: resultado.duracaoSegundos }
      : {}),
  });
  return NextResponse.json({ ok: true });
}
