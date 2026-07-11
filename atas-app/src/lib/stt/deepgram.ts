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

export async function transcreverDeepgram(
  audio: Buffer,
  mimeType: string
): Promise<ResultadoStt> {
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
      'Content-Type': mimeType,
    },
    body: new Uint8Array(audio),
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
    segmentos: segmentos.filter((s) => s.texto.length > 0),
    duracaoSegundos: dados.metadata?.duration ?? null,
  };
}
