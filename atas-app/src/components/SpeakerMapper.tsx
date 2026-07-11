'use client';

import { useMemo, useRef, useState } from 'react';
import type { SegmentoTranscricao } from '@/lib/types';

interface Props {
  reuniaoId: number;
  segmentos: SegmentoTranscricao[];
  participantes: string[];
  mapaInicial: Record<string, string>;
  onSalvo: (mapa: Record<string, string>) => void;
}

function formatarTempo(s: number): string {
  const m = Math.floor(s / 60);
  const seg = Math.floor(s % 60);
  return `${String(m).padStart(2, '0')}:${String(seg).padStart(2, '0')}`;
}

export default function SpeakerMapper({
  reuniaoId,
  segmentos,
  participantes,
  mapaInicial,
  onSalvo,
}: Props) {
  const [mapa, setMapa] = useState<Record<string, string>>(mapaInicial);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pararRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Para cada falante, escolhe o segmento mais longo como amostra de voz
  const falantes = useMemo(() => {
    const porFalante = new Map<string, SegmentoTranscricao>();
    for (const seg of segmentos) {
      const atual = porFalante.get(seg.speaker);
      if (!atual || seg.fim - seg.inicio > atual.fim - atual.inicio) {
        porFalante.set(seg.speaker, seg);
      }
    }
    return Array.from(porFalante.entries()).sort(([a], [b]) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
  }, [segmentos]);

  function ouvirAmostra(seg: SegmentoTranscricao) {
    const audio = audioRef.current;
    if (!audio) return;
    if (pararRef.current) clearTimeout(pararRef.current);
    audio.currentTime = seg.inicio;
    audio.play();
    // Toca no máximo 12s da amostra
    const duracao = Math.min(seg.fim - seg.inicio, 12);
    pararRef.current = setTimeout(() => audio.pause(), Math.max(duracao, 2) * 1000);
  }

  async function salvar() {
    setSalvando(true);
    setErro('');
    try {
      const resp = await fetch(`/api/reunioes/${reuniaoId}/falantes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mapa }),
      });
      const corpo = await resp.json();
      if (!resp.ok) throw new Error(corpo.erro || 'Erro ao salvar.');
      onSalvo(corpo.mapa);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div>
      {erro && <div className="erro">{erro}</div>}
      <p className="suave" style={{ marginBottom: '0.75rem' }}>
        A transcrição detectou {falantes.length}{' '}
        {falantes.length === 1 ? 'voz' : 'vozes diferentes'}. Ouça uma amostra
        de cada uma e associe ao participante correspondente.
      </p>
      <audio ref={audioRef} src={`/api/reunioes/${reuniaoId}/audio`} preload="metadata" />
      {falantes.map(([falante, amostra], idx) => (
        <div key={falante} className="mapeador-falante">
          <button className="botao" onClick={() => ouvirAmostra(amostra)}>
            ▶ Ouvir
          </button>
          <span style={{ minWidth: '5.5rem', fontWeight: 600 }}>
            Voz {idx + 1}
          </span>
          <span className="suave" style={{ flex: 1, minWidth: '10rem' }}>
            “{amostra.texto.slice(0, 80)}
            {amostra.texto.length > 80 ? '…' : ''}” ({formatarTempo(amostra.inicio)})
          </span>
          <select
            value={mapa[falante] ?? ''}
            onChange={(e) =>
              setMapa((atual) => ({ ...atual, [falante]: e.target.value }))
            }
          >
            <option value="">— Quem é? —</option>
            {participantes.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      ))}
      <div style={{ marginTop: '1rem' }}>
        <button className="botao botao-primario" onClick={salvar} disabled={salvando}>
          {salvando ? 'Salvando…' : 'Salvar identificação'}
        </button>
      </div>
    </div>
  );
}
