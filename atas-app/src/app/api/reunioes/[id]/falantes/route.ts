import { NextRequest, NextResponse } from 'next/server';
import { obterReuniao, obterTranscricao, salvarMapaFalantes } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  try {
    const [reuniao, transcricao] = await Promise.all([
      obterReuniao(id),
      obterTranscricao(id),
    ]);
    if (!reuniao || !transcricao) {
      return NextResponse.json(
        { erro: 'Reunião ou transcrição não encontrada.' },
        { status: 404 }
      );
    }
    const corpo = await req.json();
    const mapa: Record<string, string> = {};
    if (corpo.mapa && typeof corpo.mapa === 'object') {
      for (const [falante, nome] of Object.entries(corpo.mapa)) {
        const n = String(nome).trim();
        if (n) mapa[falante] = n;
      }
    }
    await salvarMapaFalantes(id, mapa);
    return NextResponse.json({ ok: true, mapa });
  } catch (e) {
    return NextResponse.json(
      { erro: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}
