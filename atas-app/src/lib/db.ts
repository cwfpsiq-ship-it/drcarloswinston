import { BUCKET_AUDIO, getSupabase } from './supabase';
import type { Ata, Reuniao, StatusReuniao, Transcricao } from './types';

function lancar(contexto: string, erro: { message: string } | null): void {
  if (erro) throw new Error(`${contexto}: ${erro.message}`);
}

export async function listarReunioes(): Promise<Reuniao[]> {
  const { data, error } = await getSupabase()
    .from('reunioes')
    .select('*')
    .order('data', { ascending: false })
    .order('id', { ascending: false });
  lancar('Erro ao listar reuniões', error);
  return (data ?? []) as Reuniao[];
}

export async function obterReuniao(id: number): Promise<Reuniao | null> {
  const { data, error } = await getSupabase()
    .from('reunioes')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  lancar('Erro ao buscar reunião', error);
  return (data as Reuniao) ?? null;
}

export async function obterReuniaoPorRequestId(
  requestId: string
): Promise<Reuniao | null> {
  const { data, error } = await getSupabase()
    .from('reunioes')
    .select('*')
    .eq('stt_request_id', requestId)
    .maybeSingle();
  lancar('Erro ao buscar reunião pelo request_id', error);
  return (data as Reuniao) ?? null;
}

export async function criarReuniao(
  titulo: string,
  data: string,
  participantes: string[]
): Promise<Reuniao> {
  const { data: linha, error } = await getSupabase()
    .from('reunioes')
    .insert({ titulo, data, participantes })
    .select()
    .single();
  lancar('Erro ao criar reunião', error);
  return linha as Reuniao;
}

export async function atualizarReuniao(
  id: number,
  campos: Partial<{
    titulo: string;
    data: string;
    participantes: string[];
    audio_path: string | null;
    duracao_segundos: number | null;
    status: StatusReuniao;
    erro_msg: string | null;
    stt_request_id: string | null;
  }>
): Promise<void> {
  if (Object.keys(campos).length === 0) return;
  const { error } = await getSupabase().from('reunioes').update(campos).eq('id', id);
  lancar('Erro ao atualizar reunião', error);
}

export async function excluirReuniao(id: number): Promise<void> {
  const supabase = getSupabase();
  const reuniao = await obterReuniao(id);
  if (reuniao?.audio_path) {
    await supabase.storage.from(BUCKET_AUDIO).remove([reuniao.audio_path]);
  }
  const { error } = await supabase.from('reunioes').delete().eq('id', id);
  lancar('Erro ao excluir reunião', error);
}

export async function obterTranscricao(
  reuniaoId: number
): Promise<Transcricao | null> {
  const { data, error } = await getSupabase()
    .from('transcricoes')
    .select('*')
    .eq('reuniao_id', reuniaoId)
    .maybeSingle();
  lancar('Erro ao buscar transcrição', error);
  return (data as Transcricao) ?? null;
}

export async function salvarTranscricao(
  reuniaoId: number,
  segmentos: Transcricao['segmentos'],
  provedor: string
): Promise<void> {
  const { error } = await getSupabase()
    .from('transcricoes')
    .upsert({ reuniao_id: reuniaoId, segmentos, mapa_falantes: {}, provedor });
  lancar('Erro ao salvar transcrição', error);
}

export async function salvarMapaFalantes(
  reuniaoId: number,
  mapa: Record<string, string>
): Promise<void> {
  const { error } = await getSupabase()
    .from('transcricoes')
    .update({ mapa_falantes: mapa })
    .eq('reuniao_id', reuniaoId);
  lancar('Erro ao salvar identificação de falantes', error);
}

export async function obterAta(reuniaoId: number): Promise<Ata | null> {
  const { data, error } = await getSupabase()
    .from('atas')
    .select('*')
    .eq('reuniao_id', reuniaoId)
    .maybeSingle();
  lancar('Erro ao buscar ata', error);
  return (data as Ata) ?? null;
}

export async function salvarAta(
  reuniaoId: number,
  conteudoMd: string,
  editada = false
): Promise<void> {
  const agora = new Date().toISOString();
  const { error } = editada
    ? await getSupabase()
        .from('atas')
        .update({ conteudo_md: conteudoMd, editada_em: agora })
        .eq('reuniao_id', reuniaoId)
    : await getSupabase().from('atas').upsert({
        reuniao_id: reuniaoId,
        conteudo_md: conteudoMd,
        gerada_em: agora,
        editada_em: null,
      });
  lancar('Erro ao salvar ata', error);
}

// ---- Storage de áudio ----

export async function criarUrlUploadAudio(
  caminho: string
): Promise<{ signedUrl: string; token: string }> {
  const { data, error } = await getSupabase()
    .storage.from(BUCKET_AUDIO)
    .createSignedUploadUrl(caminho, { upsert: true });
  lancar('Erro ao criar URL de upload', error);
  return { signedUrl: data!.signedUrl, token: data!.token };
}

export async function criarUrlDownloadAudio(
  caminho: string,
  expiraEmSegundos = 3600
): Promise<string> {
  const { data, error } = await getSupabase()
    .storage.from(BUCKET_AUDIO)
    .createSignedUrl(caminho, expiraEmSegundos);
  lancar('Erro ao criar URL do áudio', error);
  return data!.signedUrl;
}

export async function removerAudio(caminho: string): Promise<void> {
  await getSupabase().storage.from(BUCKET_AUDIO).remove([caminho]);
}
