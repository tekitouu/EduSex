-- EduSex Villa Victoria: corrección del guardado del calendario menstrual
-- Ejecutar UNA SOLA VEZ en Supabase > SQL Editor.
-- No elimina registros existentes.

begin;

alter table public.registros_ciclo
  add column if not exists menstruacion text,
  add column if not exists estado_animo text,
  add column if not exists sintomas text[] not null default '{}',
  add column if not exists notas text;

alter table public.registros_ciclo enable row level security;

drop policy if exists ciclo_select_propio on public.registros_ciclo;
create policy ciclo_select_propio
  on public.registros_ciclo for select to authenticated
  using (usuario_id = (select auth.uid()));

drop policy if exists ciclo_insert_propio on public.registros_ciclo;
create policy ciclo_insert_propio
  on public.registros_ciclo for insert to authenticated
  with check (usuario_id = (select auth.uid()));

drop policy if exists ciclo_update_propio on public.registros_ciclo;
create policy ciclo_update_propio
  on public.registros_ciclo for update to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

drop policy if exists ciclo_delete_propio on public.registros_ciclo;
create policy ciclo_delete_propio
  on public.registros_ciclo for delete to authenticated
  using (usuario_id = (select auth.uid()));

commit;
