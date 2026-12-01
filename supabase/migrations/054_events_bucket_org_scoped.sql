-- Bucket "events" (capas de eventos): só admin/líder da organização cuja
-- pasta é o primeiro segmento do caminho ({org_id}/{uuid}.ext) pode
-- escrever/apagar. Antes bastava estar autenticado em qualquer igreja.
update storage.buckets
   set file_size_limit = 5242880,
       allowed_mime_types = array['image/jpeg','image/png','image/webp']
 where id = 'events';

drop policy if exists "events bucket: auth insert" on storage.objects;
drop policy if exists "events bucket: auth update" on storage.objects;
drop policy if exists "events bucket: auth delete" on storage.objects;

create policy "events bucket: org admins/leaders insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'events'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and public.is_org_admin_or_leader(((storage.foldername(name))[1])::uuid)
  );

create policy "events bucket: org admins/leaders update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'events'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and public.is_org_admin_or_leader(((storage.foldername(name))[1])::uuid)
  )
  with check (
    bucket_id = 'events'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and public.is_org_admin_or_leader(((storage.foldername(name))[1])::uuid)
  );

create policy "events bucket: org admins/leaders delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'events'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and public.is_org_admin_or_leader(((storage.foldername(name))[1])::uuid)
  );
