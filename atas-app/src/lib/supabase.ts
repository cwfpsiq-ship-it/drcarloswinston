import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const BUCKET_AUDIO = 'audios';

let cliente: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (cliente) return cliente;
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) {
    throw new Error(
      'SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY não configuradas. ' +
        'Crie um projeto gratuito em supabase.com, rode o script supabase/schema.sql ' +
        'no SQL Editor e preencha as variáveis de ambiente (veja o README).'
    );
  }
  cliente = createClient(url, chave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cliente;
}
