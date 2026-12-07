-- Autenticação local (substitui o Supabase Auth)
-- Aplica este ficheiro no Postgres do Render antes de fazer deploy do novo código.

create table if not exists public.user_credentials (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  password_hash text not null,
  updated_at timestamptz not null default now()
);

-- A tabela é usada apenas pelo servidor (role dono da base de dados).
-- Não é exposta por nenhum endpoint público.
