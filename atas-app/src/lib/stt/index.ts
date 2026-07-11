import type { SegmentoTranscricao } from '../types';
import { transcreverElevenLabs } from './elevenlabs';
import { transcreverDeepgram } from './deepgram';

export interface ResultadoStt {
  segmentos: SegmentoTranscricao[];
  duracaoSegundos: number | null;
}

export interface ProvedorStt {
  nome: string;
  transcrever(audio: Buffer, mimeType: string): Promise<ResultadoStt>;
}

export function obterProvedorStt(): ProvedorStt {
  const provedor = (process.env.STT_PROVIDER || 'elevenlabs').toLowerCase();
  if (provedor === 'deepgram') {
    if (!process.env.DEEPGRAM_API_KEY) {
      throw new Error(
        'DEEPGRAM_API_KEY não configurada. Copie .env.example para .env e preencha a chave.'
      );
    }
    return { nome: 'deepgram', transcrever: transcreverDeepgram };
  }
  if (!process.env.ELEVENLABS_API_KEY) {
    throw new Error(
      'ELEVENLABS_API_KEY não configurada. Copie .env.example para .env e preencha a chave.'
    );
  }
  return { nome: 'elevenlabs', transcrever: transcreverElevenLabs };
}
