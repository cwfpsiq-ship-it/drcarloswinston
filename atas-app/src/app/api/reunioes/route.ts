import { NextRequest, NextResponse } from 'next/server';
import { criarReuniao, listarReunioes } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(listarReunioes());
}

export async function POST(req: NextRequest) {
  const corpo = await req.json();
  const titulo = String(corpo.titulo || '').trim();
  const data = String(corpo.data || '').trim();
  const participantes = Array.isArray(corpo.participantes)
    ? corpo.participantes.map((p: unknown) => String(p).trim()).filter(Boolean)
    : [];
  if (!titulo || !data) {
    return NextResponse.json(
      { erro: 'Título e data são obrigatórios.' },
      { status: 400 }
    );
  }
  const reuniao = criarReuniao(titulo, data, participantes);
  return NextResponse.json(reuniao, { status: 201 });
}
