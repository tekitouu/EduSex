-- EduSex Villa Victoria: MIGRACIÓN de compatibilidad para el esquema base
-- Ejecutar UNA VEZ en Supabase SQL Editor DESPUÉS de EduSex_Base_Datos_Supabase.sql.
-- No elimina tablas ni registros.
begin;

-- Campos adicionales usados por el formulario de ciclo de la interfaz.
alter table public.registros_ciclo
  add column if not exists menstruacion text,
  add column if not exists estado_animo text;

-- Cuestionario referenciado por los intentos del test de conocimientos.
insert into public.cuestionarios(titulo, descripcion, activo)
select 'Conocimientos generales', 'Evaluación educativa general de EduSex Villa Victoria.', true
where not exists (select 1 from public.cuestionarios where titulo = 'Conocimientos generales');

-- Almacenamiento privado para fotografías de la comunidad.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('comunidad-imagenes','comunidad-imagenes',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists comunidad_imagenes_insert_propias on storage.objects;
create policy comunidad_imagenes_insert_propias on storage.objects for insert to authenticated
with check (bucket_id='comunidad-imagenes' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists comunidad_imagenes_select_autenticados on storage.objects;
create policy comunidad_imagenes_select_autenticados on storage.objects for select to authenticated
using (bucket_id='comunidad-imagenes');
drop policy if exists comunidad_imagenes_update_propias on storage.objects;
create policy comunidad_imagenes_update_propias on storage.objects for update to authenticated
using (bucket_id='comunidad-imagenes' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check (bucket_id='comunidad-imagenes' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists comunidad_imagenes_delete_propias on storage.objects;
create policy comunidad_imagenes_delete_propias on storage.objects for delete to authenticated
using (bucket_id='comunidad-imagenes' and (storage.foldername(name))[1]=(select auth.uid())::text);

commit;
