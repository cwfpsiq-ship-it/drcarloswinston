import { NextRequest, NextResponse } from 'next/server';
import {
  atualizarReuniao,
  excluirReuniao,
  obterAta,
  obterReuniao,
  obterTranscricao,
} from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  const reuniao = obterReuniao(id);
  if (!reuniao) {
    return NextResponse.json({ erro: 'Reunião não encontrada.' }, { status: 404 });
  }
  return NextResponse.json({
    reuniao,
    transcricao: obterTranscricao(id),
    ata: obterAta(id),
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  if (!obterReuniao(id)) {
    return NextResponse.json({ erro: 'Reunião não encontrada.' }, { status: 404 });
  }
  const corpo = await req.json();
  const campos: Record<string, unknown> = {};
  if (typeof corpo.titulo === 'string') campos.titulo = corpo.titulo.trim();
  if (typeof corpo.data === 'string') campos.data = corpo.data.trim();
  if (Array.isArray(corpo.participantes)) {
    campos.participantes = corpo.participantes
      .map((p: unknown) => String(p).trim())
      .filter(Boolean);
  }
  atualizarReuniao(id, campos);
  return NextResponse.json(obterReuniao(id));
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  excluirReuniao(Number(params.id));
  return NextResponse.json({ ok: true });
}
