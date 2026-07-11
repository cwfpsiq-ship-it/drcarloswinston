import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import {
  atualizarReuniao,
  criarUrlDownloadAudio,
  criarUrlUploadAudio,
  obterReuniao,
  removerAudio,
} from '@/lib/db';
import { EXTENSOES, MIME_POR_EXTENSAO } from '@/lib/audio';

export const dynamic = 'force-dynamic';

// Passo 1 do upload: gera uma URL assinada para o navegador enviar o áudio
// DIRETO ao Supabase Storage (contorna o limite de corpo das funções do Netlify).
// Corpo: { mimeType, nomeArquivo }
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  try {
    const reuniao = await obterReuniao(id);
    if (!reuniao) {
      return NextResponse.json({ erro: 'Reunião não encontrada.' }, { status: 404 });
    }

    const corpo = await req.json();
    const mimeType = String(corpo.mimeType || '').split(';')[0].toLowerCase();
    const nomeArquivo = String(corpo.nomeArquivo || '');

    let ext = EXTENSOES[mimeType];
    if (!ext) {
      const extNome = path.extname(nomeArquivo).slice(1).toLowerCase();
      if (MIME_POR_EXTENSAO[extNome]) ext = extNome;
    }
    if (!ext) {
      return NextResponse.json(
        { erro: `Formato de áudio não suportado: ${mimeType || nomeArquivo}` },
        { status: 400 }
      );
    }

    const caminho = `reuniao-${id}-${Date.now()}.${ext}`;
    const { signedUrl } = await criarUrlUploadAudio(caminho);
    return NextResponse.json({ uploadUrl: signedUrl, caminho });
  } catch (e) {
    return NextResponse.json(
      { erro: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}

// Passo 2 do upload: o navegador confirma que o envio terminou.
// Corpo: { caminho, duracao? }
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  try {
    const reuniao = await obterReuniao(id);
    if (!reuniao) {
      return NextResponse.json({ erro: 'Reunião não encontrada.' }, { status: 404 });
    }
    const corpo = await req.json();
    const caminho = String(corpo.caminho || '');
    if (!caminho.startsWith(`reuniao-${id}-`)) {
      return NextResponse.json({ erro: 'Caminho de áudio inválido.' }, { status: 400 });
    }

    // Remove o áudio anterior se estiver trocando
    if (reuniao.audio_path && reuniao.audio_path !== caminho) {
      await removerAudio(reuniao.audio_path);
    }

    await atualizarReuniao(id, {
      audio_path: caminho,
      duracao_segundos: corpo.duracao ? Number(corpo.duracao) : null,
      status: 'gravada',
      erro_msg: null,
      stt_request_id: null,
    });
    return NextResponse.json(await obterReuniao(id));
  } catch (e) {
    return NextResponse.json(
      { erro: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}

// Playback: redireciona para uma URL assinada do Supabase (o <audio> segue o
// redirect e o Range/streaming é servido pelo próprio Supabase CDN).
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const reuniao = await obterReuniao(Number(params.id));
    if (!reuniao?.audio_path) {
      return NextResponse.json({ erro: 'Áudio não encontrado.' }, { status: 404 });
    }
    const url = await criarUrlDownloadAudio(reuniao.audio_path);
    return NextResponse.redirect(url, 302);
  } catch (e) {
    return NextResponse.json(
      { erro: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}
