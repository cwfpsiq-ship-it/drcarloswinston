-- Schema do app Atas de Reunião.
-- Rode este script uma vez no SQL Editor do seu projeto Supabase
-- (Dashboard -> SQL Editor -> New query -> colar -> Run).

create table if not exists reunioes (
  id bigint generated always as identity primary key,
  titulo text not null,
  data date not null,
  participantes jsonb not null default '[]',
  audio_path text,
  duracao_segundos double precision,
  status text not null default 'criada',
  erro_msg text,
  stt_request_id text,
  created_at timestamptz not null default now()
);

create table if not exists transcricoes (
  reuniao_id bigint primary key references reunioes(id) on delete cascade,
  segmentos jsonb not null default '[]',
  mapa_falantes jsonb not null default '{}',
  provedor text not null default ''
);

create table if not exists atas (
  reuniao_id bigint primary key references reunioes(id) on delete cascade,
  conteudo_md text not null,
  gerada_em timestamptz not null default now(),
  editada_em timestamptz
);

create index if not exists idx_reunioes_stt_request_id on reunioes (stt_request_id);

-- O app acessa o banco apenas pelo backend, com a chave service_role
-- (que ignora RLS). Manter RLS ligado bloqueia acesso anônimo direto.
alter table reunioes enable row level security;
alter table transcricoes enable row level security;
alter table atas enable row level security;

-- Bucket privado para os arquivos de áudio
insert into storage.buckets (id, name, public)
values ('audios', 'audios', false)
on conflict (id) do nothing;
