import path from 'path';

// mime -> extensão de arquivo aceita no upload
export const EXTENSOES: Record<string, string> = {
  'audio/webm': 'webm',
  'video/webm': 'webm',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/flac': 'flac',
};

export const MIME_POR_EXTENSAO: Record<string, string> = {
  webm: 'audio/webm',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  flac: 'audio/flac',
};

export function mimeDoAudio(audioPath: string): string {
  const ext = path.extname(audioPath).slice(1).toLowerCase();
  return MIME_POR_EXTENSAO[ext] ?? 'application/octet-stream';
}
