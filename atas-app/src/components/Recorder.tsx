'use client';

import { useEffect, useRef, useState } from 'react';

interface Props {
  onAudioPronto: (blob: Blob, duracaoSegundos: number) => Promise<void>;
  enviando: boolean;
}

type Estado = 'parado' | 'gravando' | 'pausado';

function formatarTempo(total: number): string {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = Math.floor(total % 60);
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export default function Recorder({ onAudioPronto, enviando }: Props) {
  const [estado, setEstado] = useState<Estado>('parado');
  const [segundos, setSegundos] = useState(0);
  const [erro, setErro] = useState('');
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const segundosRef = useRef(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      const rec = recorderRef.current;
      if (rec && rec.state !== 'inactive') {
        rec.stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  function iniciarTimer() {
    timerRef.current = setInterval(() => {
      segundosRef.current += 1;
      setSegundos(segundosRef.current);
    }, 1000);
  }

  function pararTimer() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  async function iniciar() {
    setErro('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : undefined;
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, {
          type: rec.mimeType || 'audio/webm',
        });
        if (blob.size > 0) {
          await onAudioPronto(blob, segundosRef.current);
        }
      };
      recorderRef.current = rec;
      rec.start(1000); // chunks de 1s para não perder nada em gravações longas
      segundosRef.current = 0;
      setSegundos(0);
      iniciarTimer();
      setEstado('gravando');
    } catch (e) {
      setErro(
        'Não foi possível acessar o microfone. Verifique as permissões do navegador. ' +
          (e instanceof Error ? `(${e.message})` : '')
      );
    }
  }

  function pausar() {
    recorderRef.current?.pause();
    pararTimer();
    setEstado('pausado');
  }

  function retomar() {
    recorderRef.current?.resume();
    iniciarTimer();
    setEstado('gravando');
  }

  function finalizar() {
    pararTimer();
    recorderRef.current?.stop();
    setEstado('parado');
  }

  return (
    <div className="gravador">
      {erro && <div className="erro">{erro}</div>}
      <div className={`tempo-gravacao ${estado === 'gravando' ? 'gravando-pulso' : ''}`}>
        {estado !== 'parado' ? `● ${formatarTempo(segundos)}` : formatarTempo(segundos)}
      </div>
      <div className="botoes-linha">
        {estado === 'parado' && (
          <button className="botao botao-primario botao-grande" onClick={iniciar} disabled={enviando}>
            🎙️ Iniciar gravação
          </button>
        )}
        {estado === 'gravando' && (
          <button className="botao" onClick={pausar}>
            ⏸ Pausar
          </button>
        )}
        {estado === 'pausado' && (
          <button className="botao" onClick={retomar}>
            ▶ Retomar
          </button>
        )}
        {estado !== 'parado' && (
          <button className="botao botao-primario" onClick={finalizar}>
            ⏹ Finalizar e salvar
          </button>
        )}
      </div>
      {estado !== 'parado' && (
        <p className="suave" style={{ marginTop: '0.75rem' }}>
          Mantenha esta aba aberta durante a gravação.
        </p>
      )}
    </div>
  );
}
