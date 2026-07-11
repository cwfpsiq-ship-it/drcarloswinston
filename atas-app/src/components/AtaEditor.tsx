'use client';

import { useMemo, useState } from 'react';
import { markdownParaHtml } from '@/lib/markdown';

interface Props {
  reuniaoId: number;
  conteudoInicial: string;
}

export default function AtaEditor({ reuniaoId, conteudoInicial }: Props) {
  const [conteudo, setConteudo] = useState(conteudoInicial);
  const [aba, setAba] = useState<'preview' | 'editar'>('preview');
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');

  const html = useMemo(() => markdownParaHtml(conteudo), [conteudo]);

  async function salvar() {
    setSalvando(true);
    setErro('');
    setMensagem('');
    try {
      const resp = await fetch(`/api/reunioes/${reuniaoId}/ata`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conteudo_md: conteudo }),
      });
      const corpo = await resp.json();
      if (!resp.ok) throw new Error(corpo.erro || 'Erro ao salvar.');
      setMensagem('Ata salva.');
      setTimeout(() => setMensagem(''), 3000);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="editor-ata">
      {erro && <div className="erro">{erro}</div>}
      <div className="abas">
        <button
          className={`aba ${aba === 'preview' ? 'aba-ativa' : ''}`}
          onClick={() => setAba('preview')}
        >
          Visualizar
        </button>
        <button
          className={`aba ${aba === 'editar' ? 'aba-ativa' : ''}`}
          onClick={() => setAba('editar')}
        >
          Editar
        </button>
      </div>

      {aba === 'preview' ? (
        <div className="preview-ata" dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <textarea
          value={conteudo}
          onChange={(e) => setConteudo(e.target.value)}
          spellCheck={false}
        />
      )}

      <div className="botoes-linha" style={{ justifyContent: 'flex-start', marginTop: '0.75rem' }}>
        <button className="botao botao-primario" onClick={salvar} disabled={salvando}>
          {salvando ? 'Salvando…' : 'Salvar alterações'}
        </button>
        <a className="botao" href={`/api/reunioes/${reuniaoId}/export?formato=md`}>
          ⬇ Baixar .md
        </a>
        <a className="botao" href={`/api/reunioes/${reuniaoId}/export?formato=docx`}>
          ⬇ Baixar .docx
        </a>
        {mensagem && <span style={{ color: 'var(--sucesso)', alignSelf: 'center' }}>{mensagem}</span>}
      </div>
    </div>
  );
}
