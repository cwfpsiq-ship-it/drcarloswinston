'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Recorder from '@/components/Recorder';
import SpeakerMapper from '@/components/SpeakerMapper';
import AtaEditor from '@/components/AtaEditor';
import type { Ata, Reuniao, Transcricao } from '@/lib/types';

interface Detalhe {
  reuniao: Reuniao;
  transcricao: Transcricao | null;
  ata: Ata | null;
}

function formatarTempo(s: number): string {
  const m = Math.floor(s / 60);
  const seg = Math.floor(s % 60);
  return `${String(m).padStart(2, '0')}:${String(seg).padStart(2, '0')}`;
}

// Lê a duração de um arquivo de áudio no próprio navegador
function duracaoDoArquivo(arquivo: Blob): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(arquivo);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(audio.duration) ? audio.duration : null);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    audio.src = url;
  });
}

export default function PaginaReuniao({ params }: { params: { id: string } }) {
  const id = Number(params.id);
  const [detalhe, setDetalhe] = useState<Detalhe | null>(null);
  const [erro, setErro] = useState('');
  const [enviandoAudio, setEnviandoAudio] = useState(false);
  const [gerandoAta, setGerandoAta] = useState(false);
  const [ataParcial, setAtaParcial] = useState('');
  const [mostrarTranscricao, setMostrarTranscricao] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const carregar = useCallback(async () => {
    const resp = await fetch(`/api/reunioes/${id}`);
    const corpo = await resp.json();
    if (!resp.ok) {
      setErro(corpo.erro || 'Reunião não encontrada.');
      return null;
    }
    setDetalhe(corpo as Detalhe);
    return corpo as Detalhe;
  }, [id]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // Polling enquanto estiver transcrevendo (a transcrição chega via webhook)
  useEffect(() => {
    if (detalhe?.reuniao.status === 'transcrevendo' && !pollRef.current) {
      pollRef.current = setInterval(async () => {
        const atual = await carregar();
        if (atual && atual.reuniao.status !== 'transcrevendo' && pollRef.current) {
          clearInterval(pollRef.current);
          pollRef.current = null;
        }
      }, 4000);
    }
    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [detalhe?.reuniao.status, carregar]);

  // Upload em 3 passos: pede URL assinada, envia o arquivo DIRETO ao
  // Supabase Storage (sem passar pelo Netlify) e confirma.
  async function enviarAudio(blob: Blob, duracao?: number) {
    setEnviandoAudio(true);
    setErro('');
    try {
      const mimeType = blob.type || 'application/octet-stream';
      const nomeArquivo = blob instanceof File ? blob.name : 'gravacao.webm';

      const respUrl = await fetch(`/api/reunioes/${id}/audio`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mimeType, nomeArquivo }),
      });
      const dadosUrl = await respUrl.json();
      if (!respUrl.ok) throw new Error(dadosUrl.erro || 'Erro ao preparar o upload.');

      const respUpload = await fetch(dadosUrl.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': mimeType, 'x-upsert': 'true' },
        body: blob,
      });
      if (!respUpload.ok) {
        const texto = await respUpload.text();
        throw new Error(
          `Falha no envio do áudio para o storage (${respUpload.status}): ${texto.slice(0, 200)}`
        );
      }

      const duracaoFinal = duracao ?? (await duracaoDoArquivo(blob));
      const respConfirma = await fetch(`/api/reunioes/${id}/audio`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caminho: dadosUrl.caminho, duracao: duracaoFinal }),
      });
      const corpo = await respConfirma.json();
      if (!respConfirma.ok) throw new Error(corpo.erro || 'Erro ao confirmar o upload.');
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setEnviandoAudio(false);
    }
  }

  async function transcrever() {
    setErro('');
    const resp = await fetch(`/api/reunioes/${id}/transcrever`, { method: 'POST' });
    const corpo = await resp.json();
    if (!resp.ok) {
      setErro(corpo.erro || 'Erro ao iniciar a transcrição.');
      await carregar();
      return;
    }
    await carregar();
  }

  // A ata chega em streaming: o texto vai aparecendo conforme é gerado
  async function gerarAta() {
    setGerandoAta(true);
    setAtaParcial('');
    setErro('');
    try {
      const resp = await fetch(`/api/reunioes/${id}/ata`, { method: 'POST' });
      if (!resp.ok) {
        const corpo = await resp.json();
        throw new Error(corpo.erro || 'Erro ao gerar a ata.');
      }
      const reader = resp.body!.getReader();
      const decoder = new TextDecoder();
      let texto = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        texto += decoder.decode(value, { stream: true });
        setAtaParcial(texto);
      }
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setGerandoAta(false);
      setAtaParcial('');
    }
  }

  if (erro && !detalhe) return <div className="erro">{erro}</div>;
  if (!detalhe) return <p className="suave">Carregando…</p>;

  const { reuniao, transcricao, ata } = detalhe;
  const temAudio = Boolean(reuniao.audio_path);
  const transcrita = Boolean(transcricao && transcricao.segmentos.length > 0);
  const falantesDetectados = transcricao
    ? Array.from(new Set(transcricao.segmentos.map((s) => s.speaker)))
    : [];
  const mapeamentoCompleto =
    transcricao != null &&
    falantesDetectados.every((f) => transcricao.mapa_falantes[f]);

  return (
    <>
      <h1>{reuniao.titulo}</h1>
      <p className="suave" style={{ marginBottom: '1rem' }}>
        {new Date(`${reuniao.data}T12:00:00`).toLocaleDateString('pt-BR', {
          weekday: 'long',
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        })}
        {reuniao.participantes.length > 0 &&
          ` · Participantes: ${reuniao.participantes.join(', ')}`}
      </p>

      {erro && <div className="erro">{erro}</div>}
      {reuniao.status === 'erro' && reuniao.erro_msg && (
        <div className="erro">
          Ocorreu um erro na transcrição: {reuniao.erro_msg}
        </div>
      )}

      {/* Passo 1 — Áudio */}
      <div className="cartao">
        <div className="passo-titulo">
          <span className="passo-numero">1</span>
          <h2 style={{ margin: 0 }}>Áudio da reunião</h2>
        </div>
        {temAudio ? (
          <>
            <audio controls src={`/api/reunioes/${id}/audio`} preload="metadata" />
            {reuniao.duracao_segundos ? (
              <p className="suave">
                Duração: {formatarTempo(reuniao.duracao_segundos)}
              </p>
            ) : null}
            {!transcrita && (
              <details style={{ marginTop: '0.5rem' }}>
                <summary className="suave" style={{ cursor: 'pointer' }}>
                  Trocar o áudio (gravar de novo ou enviar outro arquivo)
                </summary>
                <div style={{ marginTop: '0.75rem' }}>
                  <Recorder
                    onAudioPronto={(b, d) => enviarAudio(b, d)}
                    enviando={enviandoAudio}
                  />
                  <div className="divisor-ou">ou envie um arquivo</div>
                  <input
                    type="file"
                    accept="audio/*,.m4a,.mp3,.wav,.ogg,.webm,.flac"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) enviarAudio(f);
                    }}
                  />
                </div>
              </details>
            )}
          </>
        ) : (
          <>
            <Recorder
              onAudioPronto={(b, d) => enviarAudio(b, d)}
              enviando={enviandoAudio}
            />
            <div className="divisor-ou">ou envie um arquivo de áudio</div>
            <input
              type="file"
              accept="audio/*,.m4a,.mp3,.wav,.ogg,.webm,.flac"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) enviarAudio(f);
              }}
            />
            {enviandoAudio && <p className="suave">Enviando áudio…</p>}
          </>
        )}
      </div>

      {/* Passo 2 — Transcrição */}
      <div className="cartao">
        <div className="passo-titulo">
          <span className="passo-numero">2</span>
          <h2 style={{ margin: 0 }}>Transcrição</h2>
        </div>
        {reuniao.status === 'transcrevendo' ? (
          <p className="aviso" style={{ marginBottom: 0 }}>
            ⏳ Transcrevendo o áudio… Isso costuma levar alguns minutos para
            reuniões longas. A página atualiza sozinha — você pode até fechar
            e voltar depois.
          </p>
        ) : transcrita ? (
          <>
            <p className="suave" style={{ marginBottom: '0.5rem' }}>
              Transcrição concluída ({transcricao!.segmentos.length} falas,{' '}
              {falantesDetectados.length}{' '}
              {falantesDetectados.length === 1 ? 'voz detectada' : 'vozes detectadas'}
              ).{' '}
              <button
                className="botao"
                style={{ padding: '0.15rem 0.6rem', fontSize: '0.85rem' }}
                onClick={() => setMostrarTranscricao((v) => !v)}
              >
                {mostrarTranscricao ? 'Ocultar' : 'Ver transcrição'}
              </button>
            </p>
            {mostrarTranscricao && (
              <div className="transcricao-scroll">
                {transcricao!.segmentos.map((seg, i) => (
                  <div key={i} className="segmento">
                    <span className="tempo">{formatarTempo(seg.inicio)}</span>
                    <span className="falante">
                      {transcricao!.mapa_falantes[seg.speaker] || seg.speaker}:
                    </span>{' '}
                    {seg.texto}
                  </div>
                ))}
              </div>
            )}
            <details style={{ marginTop: '0.5rem' }}>
              <summary className="suave" style={{ cursor: 'pointer' }}>
                Transcrever novamente
              </summary>
              <button className="botao" style={{ marginTop: '0.5rem' }} onClick={transcrever}>
                🔁 Refazer transcrição
              </button>
            </details>
          </>
        ) : (
          <button
            className="botao botao-primario botao-grande"
            onClick={transcrever}
            disabled={!temAudio}
          >
            📝 Transcrever áudio
          </button>
        )}
        {!temAudio && (
          <p className="suave" style={{ marginTop: '0.5rem' }}>
            Grave ou envie o áudio no passo 1 para liberar a transcrição.
          </p>
        )}
      </div>

      {/* Passo 3 — Identificar falantes */}
      {transcrita && (
        <div className="cartao">
          <div className="passo-titulo">
            <span className="passo-numero">3</span>
            <h2 style={{ margin: 0 }}>Quem é quem?</h2>
          </div>
          <SpeakerMapper
            reuniaoId={id}
            segmentos={transcricao!.segmentos}
            participantes={reuniao.participantes}
            mapaInicial={transcricao!.mapa_falantes}
            onSalvo={() => carregar()}
          />
        </div>
      )}

      {/* Passo 4 — Ata */}
      {transcrita && (
        <div className="cartao">
          <div className="passo-titulo">
            <span className="passo-numero">4</span>
            <h2 style={{ margin: 0 }}>Ata da reunião</h2>
          </div>
          {!mapeamentoCompleto && !ata && !gerandoAta && (
            <p className="aviso">
              Dica: identifique todas as vozes no passo 3 antes de gerar a ata
              — assim ela sai com os nomes corretos.
            </p>
          )}
          {gerandoAta ? (
            <>
              <p className="suave">✨ Gerando a ata…</p>
              {ataParcial && (
                <pre
                  className="transcricao-scroll"
                  style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}
                >
                  {ataParcial}
                </pre>
              )}
            </>
          ) : ata ? (
            <>
              <details style={{ marginBottom: '0.75rem' }}>
                <summary className="suave" style={{ cursor: 'pointer' }}>
                  Gerar novamente (substitui a ata atual)
                </summary>
                <button
                  className="botao"
                  style={{ marginTop: '0.5rem' }}
                  onClick={gerarAta}
                >
                  🔁 Regerar ata
                </button>
              </details>
              <AtaEditor
                key={ata.gerada_em}
                reuniaoId={id}
                conteudoInicial={ata.conteudo_md}
              />
            </>
          ) : (
            <button
              className="botao botao-primario botao-grande"
              onClick={gerarAta}
            >
              ✨ Gerar ata
            </button>
          )}
        </div>
      )}
    </>
  );
}
