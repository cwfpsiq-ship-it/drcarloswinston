import type { SegmentoTranscricao } from '../types';
import { transcreverElevenLabs } from './elevenlabs';
import { transcreverDeepgram } from './deepgram';

// Resultado imediato (modo síncrono) ou aceite de job (modo webhook)
export type ResultadoStt =
  | {
      modo: 'concluido';
      segmentos: SegmentoTranscricao[];
      duracaoSegundos: number | null;
    }
  | { modo: 'aguardando_webhook'; requestId: string };

export interface ProvedorStt {
  nome: string;
  // Recebe uma URL assinada do áudio (o arquivo mora no Supabase Storage)
  transcrever(audioUrl: string): Promise<ResultadoStt>;
}

export function obterProvedorStt(): ProvedorStt {
  const provedor = (process.env.STT_PROVIDER || 'elevenlabs').toLowerCase();
  if (provedor === 'deepgram') {
    if (!process.env.DEEPGRAM_API_KEY) {
      throw new Error(
        'DEEPGRAM_API_KEY não configurada. Preencha a variável de ambiente (veja o README).'
      );
    }
    return { nome: 'deepgram', transcrever: transcreverDeepgram };
  }
  if (!process.env.ELEVENLABS_API_KEY) {
    throw new Error(
      'ELEVENLABS_API_KEY não configurada. Preencha a variável de ambiente (veja o README).'
    );
  }
  return { nome: 'elevenlabs', transcrever: transcreverElevenLabs };
}
