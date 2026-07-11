import { NextRequest, NextResponse } from 'next/server';
import { criarReuniao, listarReunioes } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json(await listarReunioes());
  } catch (e) {
    return NextResponse.json(
      { erro: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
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
  try {
    const reuniao = await criarReuniao(titulo, data, participantes);
    return NextResponse.json(reuniao, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { erro: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}
