// Renderizador Markdown minimalista para o preview da ata
// (títulos, negrito/itálico, listas e tabelas). Escapa HTML antes de tudo.

function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inline(texto: string): string {
  return texto
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

function ehLinhaDeTabela(l: string): boolean {
  return l.trim().startsWith('|') && l.trim().endsWith('|');
}

function celulas(l: string): string[] {
  return l
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

export function markdownParaHtml(markdown: string): string {
  const linhas = escaparHtml(markdown).split('\n');
  const html: string[] = [];
  let i = 0;
  let listaAberta: 'ul' | 'ol' | null = null;

  const fecharLista = () => {
    if (listaAberta) {
      html.push(`</${listaAberta}>`);
      listaAberta = null;
    }
  };

  while (i < linhas.length) {
    const linha = linhas[i].trim();

    if (!linha) {
      fecharLista();
      i++;
      continue;
    }

    if (ehLinhaDeTabela(linha)) {
      fecharLista();
      const tabela: string[] = [];
      while (i < linhas.length && ehLinhaDeTabela(linhas[i].trim())) {
        tabela.push(linhas[i].trim());
        i++;
      }
      const dados = tabela.filter((l) => !/^\|[\s:|-]+\|$/.test(l)).map(celulas);
      if (dados.length) {
        html.push('<table>');
        dados.forEach((cs, idx) => {
          const tag = idx === 0 ? 'th' : 'td';
          html.push(
            `<tr>${cs.map((c) => `<${tag}>${inline(c)}</${tag}>`).join('')}</tr>`
          );
        });
        html.push('</table>');
      }
      continue;
    }

    if (linha.startsWith('### ')) {
      fecharLista();
      html.push(`<h3>${inline(linha.slice(4))}</h3>`);
    } else if (linha.startsWith('## ')) {
      fecharLista();
      html.push(`<h2>${inline(linha.slice(3))}</h2>`);
    } else if (linha.startsWith('# ')) {
      fecharLista();
      html.push(`<h1>${inline(linha.slice(2))}</h1>`);
    } else if (/^[-*] /.test(linha)) {
      if (listaAberta !== 'ul') {
        fecharLista();
        html.push('<ul>');
        listaAberta = 'ul';
      }
      html.push(`<li>${inline(linha.slice(2))}</li>`);
    } else if (/^\d+\. /.test(linha)) {
      if (listaAberta !== 'ol') {
        fecharLista();
        html.push('<ol>');
        listaAberta = 'ol';
      }
      html.push(`<li>${inline(linha.replace(/^\d+\. /, ''))}</li>`);
    } else {
      fecharLista();
      html.push(`<p>${inline(linha)}</p>`);
    }
    i++;
  }
  fecharLista();
  return html.join('\n');
}
