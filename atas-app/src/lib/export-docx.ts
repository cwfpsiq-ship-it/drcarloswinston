import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

// Converte trechos com **negrito** em TextRuns
function runsDeLinha(texto: string): TextRun[] {
  const runs: TextRun[] = [];
  const partes = texto.split(/(\*\*[^*]+\*\*)/g);
  for (const parte of partes) {
    if (!parte) continue;
    if (parte.startsWith('**') && parte.endsWith('**')) {
      runs.push(new TextRun({ text: parte.slice(2, -2), bold: true }));
    } else {
      runs.push(new TextRun(parte));
    }
  }
  return runs.length ? runs : [new TextRun('')];
}

function ehLinhaDeTabela(linha: string): boolean {
  return linha.trim().startsWith('|') && linha.trim().endsWith('|');
}

function celulasDaLinha(linha: string): string[] {
  return linha
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

// Conversor simples de Markdown (títulos, listas, tabelas, parágrafos) para DOCX
export async function markdownParaDocx(markdown: string): Promise<Buffer> {
  const linhas = markdown.split('\n');
  const filhos: (Paragraph | Table)[] = [];

  let i = 0;
  while (i < linhas.length) {
    const linha = linhas[i];
    const aparada = linha.trim();

    if (!aparada) {
      i++;
      continue;
    }

    if (ehLinhaDeTabela(aparada)) {
      const linhasTabela: string[] = [];
      while (i < linhas.length && ehLinhaDeTabela(linhas[i].trim())) {
        linhasTabela.push(linhas[i].trim());
        i++;
      }
      const dados = linhasTabela
        .filter((l) => !/^\|[\s:|-]+\|$/.test(l))
        .map(celulasDaLinha);
      if (dados.length > 0) {
        filhos.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: dados.map(
              (celulas, idx) =>
                new TableRow({
                  children: celulas.map(
                    (c) =>
                      new TableCell({
                        children: [
                          new Paragraph({
                            children:
                              idx === 0
                                ? [new TextRun({ text: c.replace(/\*\*/g, ''), bold: true })]
                                : runsDeLinha(c),
                          }),
                        ],
                      })
                  ),
                })
            ),
          })
        );
        filhos.push(new Paragraph(''));
      }
      continue;
    }

    if (aparada.startsWith('# ')) {
      filhos.push(
        new Paragraph({
          children: runsDeLinha(aparada.slice(2)),
          heading: HeadingLevel.HEADING_1,
        })
      );
    } else if (aparada.startsWith('## ')) {
      filhos.push(
        new Paragraph({
          children: runsDeLinha(aparada.slice(3)),
          heading: HeadingLevel.HEADING_2,
        })
      );
    } else if (aparada.startsWith('### ')) {
      filhos.push(
        new Paragraph({
          children: runsDeLinha(aparada.slice(4)),
          heading: HeadingLevel.HEADING_3,
        })
      );
    } else if (/^[-*] /.test(aparada)) {
      filhos.push(
        new Paragraph({
          children: runsDeLinha(aparada.slice(2)),
          bullet: { level: 0 },
        })
      );
    } else if (/^\d+\. /.test(aparada)) {
      filhos.push(
        new Paragraph({
          children: runsDeLinha(aparada.replace(/^\d+\. /, '')),
          bullet: { level: 0 },
        })
      );
    } else {
      filhos.push(new Paragraph({ children: runsDeLinha(aparada) }));
    }
    i++;
  }

  const doc = new Document({ sections: [{ children: filhos }] });
  return Packer.toBuffer(doc);
}
