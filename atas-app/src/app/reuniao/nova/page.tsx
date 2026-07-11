'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function NovaReuniao() {
  const router = useRouter();
  const [titulo, setTitulo] = useState('');
  const [data, setData] = useState(() => new Date().toISOString().slice(0, 10));
  const [participantes, setParticipantes] = useState<string[]>(['', '']);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  function alterarParticipante(i: number, valor: string) {
    setParticipantes((atual) => atual.map((p, j) => (j === i ? valor : p)));
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro('');
    setSalvando(true);
    try {
      const resp = await fetch('/api/reunioes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo,
          data,
          participantes: participantes.map((p) => p.trim()).filter(Boolean),
        }),
      });
      const corpo = await resp.json();
      if (!resp.ok) throw new Error(corpo.erro || 'Erro ao criar reunião.');
      router.push(`/reuniao/${corpo.id}`);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
      setSalvando(false);
    }
  }

  return (
    <>
      <h1>Nova reunião</h1>
      <form className="cartao" onSubmit={salvar}>
        {erro && <div className="erro">{erro}</div>}
        <div className="campo">
          <label htmlFor="titulo">Título da reunião</label>
          <input
            id="titulo"
            type="text"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ex.: Reunião da equipe do ambulatório"
            required
          />
        </div>
        <div className="campo">
          <label htmlFor="data">Data</label>
          <input
            id="data"
            type="date"
            value={data}
            onChange={(e) => setData(e.target.value)}
            required
          />
        </div>
        <div className="campo">
          <label>Participantes</label>
          <p className="suave" style={{ marginBottom: '0.5rem' }}>
            Informe os nomes — eles entram no cabeçalho da ata e são usados
            para identificar quem falou.
          </p>
          {participantes.map((p, i) => (
            <div key={i} className="linha-participante">
              <input
                type="text"
                value={p}
                onChange={(e) => alterarParticipante(i, e.target.value)}
                placeholder={`Participante ${i + 1}`}
              />
              {participantes.length > 1 && (
                <button
                  type="button"
                  className="botao"
                  onClick={() =>
                    setParticipantes((atual) => atual.filter((_, j) => j !== i))
                  }
                  aria-label="Remover participante"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            className="botao"
            onClick={() => setParticipantes((atual) => [...atual, ''])}
          >
            + Adicionar participante
          </button>
        </div>
        <button type="submit" className="botao botao-primario botao-grande" disabled={salvando}>
          {salvando ? 'Criando…' : 'Criar e ir para a gravação →'}
        </button>
      </form>
    </>
  );
}
