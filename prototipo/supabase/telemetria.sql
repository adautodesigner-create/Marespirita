-- Telemetria anônima do Leitura Espírita — aplicado no projeto Supabase "leitura-espirita" (01/12/2026).
-- Cria a tabela de eventos (inserção pública e limitada), e leitura apenas para
-- administradores autenticados (usuários listados em public.admins).

create table if not exists public.eventos (
  id          bigserial primary key,
  criado_em   timestamptz not null default now(),
  recebido_em timestamptz not null default now(),
  evento      text not null check (char_length(evento) between 1 and 40),
  tela        text check (char_length(tela) <= 30),
  sessao      text not null check (char_length(sessao) between 4 and 20),
  visitante   text not null check (char_length(visitante) between 4 and 20),
  dispositivo text check (dispositivo in ('celular','tablet','computador')),
  dados       jsonb not null default '{}'::jsonb check (pg_column_size(dados) < 2048)
);
create index if not exists eventos_criado_em_idx on public.eventos (criado_em);
create index if not exists eventos_evento_idx on public.eventos (evento, criado_em);

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.eventos enable row level security;
alter table public.admins  enable row level security;

-- privilégios mínimos: o público só insere (nas colunas abaixo); administradores só leem
revoke all on public.eventos from anon, authenticated;
revoke all on public.admins from anon, authenticated;
grant insert (criado_em, evento, tela, sessao, visitante, dispositivo, dados) on public.eventos to anon, authenticated;
grant select on public.eventos to authenticated;
grant select on public.admins to authenticated;
grant usage, select on sequence public.eventos_id_seq to anon, authenticated;

-- qualquer visitante pode INSERIR eventos (nunca ler, alterar ou apagar)
drop policy if exists "inserir eventos" on public.eventos;
create policy "inserir eventos" on public.eventos
  for insert to anon, authenticated
  with check (criado_em > now() - interval '2 days' and criado_em < now() + interval '1 hour');

-- só administradores leem
drop policy if exists "admins leem eventos" on public.eventos;
create policy "admins leem eventos" on public.eventos
  for select to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

drop policy if exists "admin ve a si mesmo" on public.admins;
create policy "admin ve a si mesmo" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

-- limpeza automática: apaga eventos com mais de 400 dias (rodar diariamente via pg_cron, se ativado)
-- select cron.schedule('limpar-eventos', '17 4 * * *', $$delete from public.eventos where criado_em < now() - interval '400 days'$$);

-- Depois de criar o seu usuário em Authentication > Users:
-- insert into public.admins (user_id) values ('<uuid do seu usuário>');
