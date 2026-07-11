import { NextRequest, NextResponse } from 'next/server';
import {
  atualizarReuniao,
  obterAta,
  obterReuniao,
  obterTranscricao,
  salvarAta,
} from '@/lib/db';
import { gerarAta, montarTranscricaoComNomes } from '@/lib/llm/deepseek';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

// Gera (ou regenera) a ata via LLM
export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  const reuniao = obterReuniao(id);
  const transcricao = obterTranscricao(id);
  if (!reuniao || !transcricao || transcricao.segmentos.length === 0) {
    return NextResponse.json(
      { erro: 'A reunião precisa estar transcrita antes de gerar a ata.' },
      { status: 400 }
    );
  }
  try {
    const texto = montarTranscricaoComNomes(
      transcricao.segmentos,
      transcricao.mapa_falantes
    );
    const conteudo = await gerarAta(reuniao, texto);
    salvarAta(id, conteudo);
    atualizarReuniao(id, { status: 'ata_gerada', erro_msg: null });
    return NextResponse.json(obterAta(id));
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
  if (!obterAta(id)) {
    return NextResponse.json({ erro: 'Ata não encontrada.' }, { status: 404 });
  }
  const corpo = await req.json();
  const conteudo = String(corpo.conteudo_md || '');
  if (!conteudo.trim()) {
    return NextResponse.json({ erro: 'Conteúdo vazio.' }, { status: 400 });
  }
  salvarAta(id, conteudo, true);
  return NextResponse.json(obterAta(id));
}
