-- Líderes também gerem o repertório (a app já lhes mostra o botão de apagar;
-- a regra de não apagar músicas em eventos futuros vive em deleteSongAction).
drop policy if exists "songs: admins can delete" on public.songs;
create policy "songs: admins/leaders can delete" on public.songs
  for delete using (public.is_org_admin_or_leader(org_id));

-- Aviso do linter: search_path mutável numa função de trigger.
alter function public.catalog_songs_no_overwrite() set search_path = public;
