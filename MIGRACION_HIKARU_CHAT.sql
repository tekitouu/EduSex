-- EduSex: persistencia del historial de Hikaru.
-- Ejecutar una sola vez en Supabase SQL Editor después del esquema base.
begin;
create table if not exists public.mensajes_chat (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users(id) on delete cascade,
  rol text not null check (rol in ('user','assistant')),
  contenido text not null check (char_length(trim(contenido)) between 1 and 2000),
  creado_en timestamptz not null default now()
);
create index if not exists idx_mensajes_chat_usuario_fecha
  on public.mensajes_chat(usuario_id, creado_en);
alter table public.mensajes_chat enable row level security;
drop policy if exists mensajes_chat_select_propios on public.mensajes_chat;
create policy mensajes_chat_select_propios on public.mensajes_chat
  for select to authenticated using (usuario_id=(select auth.uid()));
drop policy if exists mensajes_chat_insert_propios on public.mensajes_chat;
create policy mensajes_chat_insert_propios on public.mensajes_chat
  for insert to authenticated with check (usuario_id=(select auth.uid()));
revoke all on public.mensajes_chat from anon;
grant select,insert on public.mensajes_chat to authenticated;
commit;
