'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Reuniao } from '@/lib/types';

const ROTULO_STATUS: Record<string, string> = {
  criada: 'Sem áudio',
  gravada: 'Áudio pronto',
  transcrevendo: 'Transcrevendo…',
  transcrita: 'Transcrita',
  ata_gerada: 'Ata gerada',
  erro: 'Erro',
};

export default function PaginaInicial() {
  const [reunioes, setReunioes] = useState<Reuniao[] | null>(null);
  const [erro, setErro] = useState('');

  const carregar = () =>
    fetch('/api/reunioes')
      .then(async (r) => {
        const corpo = await r.json();
        if (!r.ok) {
          setErro(corpo.erro || 'Erro ao carregar reuniões.');
          setReunioes([]);
          return;
        }
        setErro('');
        setReunioes(corpo);
      })
      .catch((e) => {
        setErro(String(e));
        setReunioes([]);
      });

  useEffect(() => {
    carregar();
  }, []);

  async function excluir(id: number, titulo: string) {
    if (!confirm(`Excluir a reunião "${titulo}"? O áudio, a transcrição e a ata serão apagados.`)) {
      return;
    }
    await fetch(`/api/reunioes/${id}`, { method: 'DELETE' });
    carregar();
  }

  return (
    <>
      <h1>Reuniões</h1>
      {erro && <div className="erro">{erro}</div>}
      <div className="cartao">
        {reunioes === null ? (
          <p className="suave">Carregando…</p>
        ) : reunioes.length === 0 ? (
          <p className="suave">
            Nenhuma reunião ainda.{' '}
            <Link href="/reuniao/nova">Crie a primeira reunião</Link> para
            gravar ou enviar um áudio.
          </p>
        ) : (
          <ul className="lista-reunioes">
            {reunioes.map((r) => (
              <li key={r.id} className="item-reuniao">
                <div>
                  <Link href={`/reuniao/${r.id}`}>{r.titulo}</Link>
                  <div className="suave">
                    {new Date(`${r.data}T12:00:00`).toLocaleDateString('pt-BR')}
                    {r.participantes.length > 0 &&
                      ` · ${r.participantes.join(', ')}`}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span className={`selo selo-${r.status}`}>
                    {ROTULO_STATUS[r.status] ?? r.status}
                  </span>
                  <button
                    className="botao botao-perigo"
                    onClick={() => excluir(r.id, r.titulo)}
                  >
                    Excluir
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
