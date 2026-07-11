import type { SegmentoTranscricao } from '../types';
import type { ResultadoStt } from './index';

interface UtteranceDeepgram {
  start: number;
  end: number;
  transcript: string;
  speaker?: number;
}

interface RespostaDeepgram {
  metadata?: { duration?: number };
  results?: {
    utterances?: UtteranceDeepgram[];
    channels?: Array<{
      alternatives?: Array<{ transcript?: string }>;
    }>;
  };
}

// Modo síncrono com áudio por URL. Atenção: no Netlify o timeout de função
// (~10s) limita este provedor a gravações curtas; prefira a ElevenLabs
// com webhook para reuniões longas.
export async function transcreverDeepgram(audioUrl: string): Promise<ResultadoStt> {
  const params = new URLSearchParams({
    model: 'nova-2',
    language: 'pt-BR',
    diarize: 'true',
    utterances: 'true',
    smart_format: 'true',
    punctuate: 'true',
  });
  const resp = await fetch(`https://api.deepgram.com/v1/listen?${params}`, {
    method: 'POST',
    headers: {
      Authorization: `Token ${process.env.DEEPGRAM_API_KEY!}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ url: audioUrl }),
  });
  if (!resp.ok) {
    const corpo = await resp.text();
    throw new Error(`Deepgram retornou ${resp.status}: ${corpo.slice(0, 500)}`);
  }
  const dados = (await resp.json()) as RespostaDeepgram;

  const utterances = dados.results?.utterances ?? [];
  let segmentos: SegmentoTranscricao[];
  if (utterances.length > 0) {
    segmentos = utterances.map((u) => ({
      speaker: `speaker_${u.speaker ?? 0}`,
      inicio: u.start,
      fim: u.end,
      texto: u.transcript.trim(),
    }));
  } else {
    const texto =
      dados.results?.channels?.[0]?.alternatives?.[0]?.transcript ?? '';
    segmentos = texto
      ? [{ speaker: 'speaker_0', inicio: 0, fim: 0, texto }]
      : [];
  }
  return {
    modo: 'concluido',
    segmentos: segmentos.filter((s) => s.texto.length > 0),
    duracaoSegundos: dados.metadata?.duration ?? null,
  };
}
