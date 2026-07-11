import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import type { Ata, Reuniao, StatusReuniao, Transcricao } from './types';

const DATA_DIR = path.join(process.cwd(), 'data');
export const AUDIO_DIR = path.join(DATA_DIR, 'audio');

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (db) return db;
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  db = new Database(path.join(DATA_DIR, 'app.db'));
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS reunioes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      data TEXT NOT NULL,
      participantes TEXT NOT NULL DEFAULT '[]',
      audio_path TEXT,
      duracao_segundos REAL,
      status TEXT NOT NULL DEFAULT 'criada',
      erro_msg TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS transcricoes (
      reuniao_id INTEGER PRIMARY KEY REFERENCES reunioes(id) ON DELETE CASCADE,
      segmentos TEXT NOT NULL DEFAULT '[]',
      mapa_falantes TEXT NOT NULL DEFAULT '{}',
      provedor TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS atas (
      reuniao_id INTEGER PRIMARY KEY REFERENCES reunioes(id) ON DELETE CASCADE,
      conteudo_md TEXT NOT NULL,
      gerada_em TEXT NOT NULL DEFAULT (datetime('now')),
      editada_em TEXT
    );
  `);
  return db;
}

interface ReuniaoRow {
  id: number;
  titulo: string;
  data: string;
  participantes: string;
  audio_path: string | null;
  duracao_segundos: number | null;
  status: StatusReuniao;
  erro_msg: string | null;
  created_at: string;
}

function rowToReuniao(row: ReuniaoRow): Reuniao {
  return { ...row, participantes: JSON.parse(row.participantes) };
}

export function listarReunioes(): Reuniao[] {
  const rows = getDb()
    .prepare('SELECT * FROM reunioes ORDER BY data DESC, id DESC')
    .all() as ReuniaoRow[];
  return rows.map(rowToReuniao);
}

export function obterReuniao(id: number): Reuniao | null {
  const row = getDb().prepare('SELECT * FROM reunioes WHERE id = ?').get(id) as
    | ReuniaoRow
    | undefined;
  return row ? rowToReuniao(row) : null;
}

export function criarReuniao(
  titulo: string,
  data: string,
  participantes: string[]
): Reuniao {
  const info = getDb()
    .prepare('INSERT INTO reunioes (titulo, data, participantes) VALUES (?, ?, ?)')
    .run(titulo, data, JSON.stringify(participantes));
  return obterReuniao(Number(info.lastInsertRowid))!;
}

export function atualizarReuniao(
  id: number,
  campos: Partial<{
    titulo: string;
    data: string;
    participantes: string[];
    audio_path: string | null;
    duracao_segundos: number | null;
    status: StatusReuniao;
    erro_msg: string | null;
  }>
): void {
  const sets: string[] = [];
  const valores: unknown[] = [];
  for (const [chave, valor] of Object.entries(campos)) {
    sets.push(`${chave} = ?`);
    valores.push(chave === 'participantes' ? JSON.stringify(valor) : valor);
  }
  if (sets.length === 0) return;
  valores.push(id);
  getDb()
    .prepare(`UPDATE reunioes SET ${sets.join(', ')} WHERE id = ?`)
    .run(...valores);
}

export function excluirReuniao(id: number): void {
  const reuniao = obterReuniao(id);
  if (reuniao?.audio_path) {
    const caminho = path.join(AUDIO_DIR, reuniao.audio_path);
    if (fs.existsSync(caminho)) fs.unlinkSync(caminho);
  }
  const conn = getDb();
  conn.prepare('DELETE FROM atas WHERE reuniao_id = ?').run(id);
  conn.prepare('DELETE FROM transcricoes WHERE reuniao_id = ?').run(id);
  conn.prepare('DELETE FROM reunioes WHERE id = ?').run(id);
}

interface TranscricaoRow {
  reuniao_id: number;
  segmentos: string;
  mapa_falantes: string;
  provedor: string;
}

export function obterTranscricao(reuniaoId: number): Transcricao | null {
  const row = getDb()
    .prepare('SELECT * FROM transcricoes WHERE reuniao_id = ?')
    .get(reuniaoId) as TranscricaoRow | undefined;
  if (!row) return null;
  return {
    reuniao_id: row.reuniao_id,
    segmentos: JSON.parse(row.segmentos),
    mapa_falantes: JSON.parse(row.mapa_falantes),
    provedor: row.provedor,
  };
}

export function salvarTranscricao(
  reuniaoId: number,
  segmentos: Transcricao['segmentos'],
  provedor: string
): void {
  getDb()
    .prepare(
      `INSERT INTO transcricoes (reuniao_id, segmentos, mapa_falantes, provedor)
       VALUES (?, ?, '{}', ?)
       ON CONFLICT(reuniao_id) DO UPDATE SET segmentos = excluded.segmentos,
         mapa_falantes = '{}', provedor = excluded.provedor`
    )
    .run(reuniaoId, JSON.stringify(segmentos), provedor);
}

export function salvarMapaFalantes(
  reuniaoId: number,
  mapa: Record<string, string>
): void {
  getDb()
    .prepare('UPDATE transcricoes SET mapa_falantes = ? WHERE reuniao_id = ?')
    .run(JSON.stringify(mapa), reuniaoId);
}

export function obterAta(reuniaoId: number): Ata | null {
  const row = getDb()
    .prepare('SELECT * FROM atas WHERE reuniao_id = ?')
    .get(reuniaoId) as Ata | undefined;
  return row ?? null;
}

export function salvarAta(reuniaoId: number, conteudoMd: string, editada = false): void {
  if (editada) {
    getDb()
      .prepare(
        `UPDATE atas SET conteudo_md = ?, editada_em = datetime('now') WHERE reuniao_id = ?`
      )
      .run(conteudoMd, reuniaoId);
  } else {
    getDb()
      .prepare(
        `INSERT INTO atas (reuniao_id, conteudo_md, gerada_em, editada_em)
         VALUES (?, ?, datetime('now'), NULL)
         ON CONFLICT(reuniao_id) DO UPDATE SET conteudo_md = excluded.conteudo_md,
           gerada_em = datetime('now'), editada_em = NULL`
      )
      .run(reuniaoId, conteudoMd);
  }
}
