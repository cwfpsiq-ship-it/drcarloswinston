import fs from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { AUDIO_DIR, atualizarReuniao, obterReuniao } from '@/lib/db';
import { EXTENSOES, MIME_POR_EXTENSAO, mimeDoAudio } from '@/lib/audio';

export const dynamic = 'force-dynamic';

// Upload (gravação do navegador ou arquivo escolhido pelo usuário)
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  const reuniao = obterReuniao(id);
  if (!reuniao) {
    return NextResponse.json({ erro: 'Reunião não encontrada.' }, { status: 404 });
  }

  const form = await req.formData();
  const arquivo = form.get('audio');
  if (!(arquivo instanceof File) || arquivo.size === 0) {
    return NextResponse.json({ erro: 'Nenhum áudio enviado.' }, { status: 400 });
  }

  const tipo = (arquivo.type || '').split(';')[0].toLowerCase();
  let ext = EXTENSOES[tipo];
  if (!ext) {
    const extNome = path.extname(arquivo.name).slice(1).toLowerCase();
    if (MIME_POR_EXTENSAO[extNome]) ext = extNome;
  }
  if (!ext) {
    return NextResponse.json(
      { erro: `Formato de áudio não suportado: ${tipo || arquivo.name}` },
      { status: 400 }
    );
  }

  // Remove áudio anterior, se estiver trocando
  if (reuniao.audio_path) {
    const anterior = path.join(AUDIO_DIR, reuniao.audio_path);
    if (fs.existsSync(anterior)) fs.unlinkSync(anterior);
  }

  const nomeArquivo = `reuniao-${id}-${Date.now()}.${ext}`;
  const buffer = Buffer.from(await arquivo.arrayBuffer());
  fs.writeFileSync(path.join(AUDIO_DIR, nomeArquivo), buffer);

  const duracao = form.get('duracao');
  atualizarReuniao(id, {
    audio_path: nomeArquivo,
    duracao_segundos: duracao ? Number(duracao) : null,
    status: 'gravada',
    erro_msg: null,
  });
  return NextResponse.json(obterReuniao(id));
}

// Playback do áudio salvo (usado pelo <audio> e pelo mapeamento de falantes)
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const reuniao = obterReuniao(Number(params.id));
  if (!reuniao?.audio_path) {
    return NextResponse.json({ erro: 'Áudio não encontrado.' }, { status: 404 });
  }
  const caminho = path.join(AUDIO_DIR, reuniao.audio_path);
  if (!fs.existsSync(caminho)) {
    return NextResponse.json({ erro: 'Arquivo de áudio ausente.' }, { status: 404 });
  }

  const stat = fs.statSync(caminho);
  const mime = mimeDoAudio(reuniao.audio_path);
  const range = req.headers.get('range');

  if (range) {
    const m = /bytes=(\d*)-(\d*)/.exec(range);
    const inicio = m && m[1] ? parseInt(m[1], 10) : 0;
    const fim = m && m[2] ? Math.min(parseInt(m[2], 10), stat.size - 1) : stat.size - 1;
    const trecho = await fs.promises
      .readFile(caminho)
      .then((b) => b.subarray(inicio, fim + 1));
    return new NextResponse(new Uint8Array(trecho), {
      status: 206,
      headers: {
        'Content-Type': mime,
        'Content-Range': `bytes ${inicio}-${fim}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': String(fim - inicio + 1),
      },
    });
  }

  const conteudo = await fs.promises.readFile(caminho);
  return new NextResponse(new Uint8Array(conteudo), {
    headers: {
      'Content-Type': mime,
      'Content-Length': String(stat.size),
      'Accept-Ranges': 'bytes',
    },
  });
}
