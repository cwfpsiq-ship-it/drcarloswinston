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
  try {
    const reuniao = await obterReuniao(id);
    if (!reuniao) {
      return NextResponse.json({ erro: 'Reunião não encontrada.' }, { status: 404 });
    }
    const [transcricao, ata] = await Promise.all([
      obterTranscricao(id),
      obterAta(id),
    ]);
    return NextResponse.json({ reuniao, transcricao, ata });
  } catch (e) {
    return NextResponse.json(
      { erro: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  if (!(await obterReuniao(id))) {
    return NextResponse.json({ erro: 'Reunião não encontrada.' }, { status: 404 });
  }
  const corpo = await req.json();
  const campos: Parameters<typeof atualizarReuniao>[1] = {};
  if (typeof corpo.titulo === 'string') campos.titulo = corpo.titulo.trim();
  if (typeof corpo.data === 'string') campos.data = corpo.data.trim();
  if (Array.isArray(corpo.participantes)) {
    campos.participantes = corpo.participantes
      .map((p: unknown) => String(p).trim())
      .filter(Boolean);
  }
  await atualizarReuniao(id, campos);
  return NextResponse.json(await obterReuniao(id));
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  await excluirReuniao(Number(params.id));
  return NextResponse.json({ ok: true });
}
