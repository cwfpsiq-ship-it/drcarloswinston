import fs from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { AUDIO_DIR, atualizarReuniao, obterReuniao, salvarTranscricao } from '@/lib/db';
import { mimeDoAudio } from '@/lib/audio';
import { obterProvedorStt } from '@/lib/stt';

export const dynamic = 'force-dynamic';
export const maxDuration = 600;

async function executarTranscricao(id: number, audioPath: string) {
  try {
    const provedor = obterProvedorStt();
    const audio = fs.readFileSync(path.join(AUDIO_DIR, audioPath));
    const resultado = await provedor.transcrever(audio, mimeDoAudio(audioPath));
    salvarTranscricao(id, resultado.segmentos, provedor.nome);
    const campos: Parameters<typeof atualizarReuniao>[1] = {
      status: 'transcrita',
      erro_msg: null,
    };
    const reuniao = obterReuniao(id);
    if (resultado.duracaoSegundos && !reuniao?.duracao_segundos) {
      campos.duracao_segundos = resultado.duracaoSegundos;
    }
    atualizarReuniao(id, campos);
  } catch (e) {
    atualizarReuniao(id, {
      status: 'erro',
      erro_msg: e instanceof Error ? e.message : String(e),
    });
  }
}

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  const reuniao = obterReuniao(id);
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
    return NextResponse.json({ erro: 'Transcrição já em andamento.' }, { status: 409 });
  }

  // Valida a configuração antes de marcar como "transcrevendo"
  try {
    obterProvedorStt();
  } catch (e) {
    return NextResponse.json(
      { erro: e instanceof Error ? e.message : String(e) },
      { status: 400 }
    );
  }

  atualizarReuniao(id, { status: 'transcrevendo', erro_msg: null });
  // Roda em segundo plano; o cliente acompanha via polling do status
  void executarTranscricao(id, reuniao.audio_path);
  return NextResponse.json({ ok: true, status: 'transcrevendo' }, { status: 202 });
}
