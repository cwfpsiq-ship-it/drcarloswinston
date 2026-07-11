export type StatusReuniao =
  | 'criada'
  | 'gravada'
  | 'transcrevendo'
  | 'transcrita'
  | 'ata_gerada'
  | 'erro';

export interface Reuniao {
  id: number;
  titulo: string;
  data: string; // ISO yyyy-mm-dd
  participantes: string[];
  audio_path: string | null;
  duracao_segundos: number | null;
  status: StatusReuniao;
  erro_msg: string | null;
  stt_request_id: string | null;
  created_at: string;
}

export interface SegmentoTranscricao {
  speaker: string; // ex: "speaker_0"
  inicio: number; // segundos
  fim: number; // segundos
  texto: string;
}

export interface Transcricao {
  reuniao_id: number;
  segmentos: SegmentoTranscricao[];
  mapa_falantes: Record<string, string>; // speaker_0 -> "Dr. Carlos"
  provedor: string;
}

export interface Ata {
  reuniao_id: number;
  conteudo_md: string;
  gerada_em: string;
  editada_em: string | null;
}
