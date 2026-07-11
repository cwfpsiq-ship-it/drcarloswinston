import { NextRequest, NextResponse } from 'next/server';
import { obterAta, obterReuniao } from '@/lib/db';
import { markdownParaDocx } from '@/lib/export-docx';

export const dynamic = 'force-dynamic';

function nomeArquivoSeguro(titulo: string): string {
  return (
    titulo
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'ata'
  );
}

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  try {
    const [reuniao, ata] = await Promise.all([obterReuniao(id), obterAta(id)]);
    if (!reuniao || !ata) {
      return NextResponse.json({ erro: 'Ata não encontrada.' }, { status: 404 });
    }

    const formato = req.nextUrl.searchParams.get('formato') || 'md';
    const base = `ata-${nomeArquivoSeguro(reuniao.titulo)}-${reuniao.data}`;

    if (formato === 'docx') {
      const buffer = await markdownParaDocx(ata.conteudo_md);
      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          'Content-Type':
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'Content-Disposition': `attachment; filename="${base}.docx"`,
        },
      });
    }

    return new NextResponse(ata.conteudo_md, {
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': `attachment; filename="${base}.md"`,
      },
    });
  } catch (e) {
    return NextResponse.json(
      { erro: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}
