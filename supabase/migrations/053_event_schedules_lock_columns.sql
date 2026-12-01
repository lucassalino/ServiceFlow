-- Ninguém (nem o próprio, nem admin/líder) muda a que evento ou pessoa uma
-- escala pertence por UPDATE: isso permitia a um membro "mudar-se" para uma
-- escala de outra organização. Mudar de evento/pessoa = apagar + inserir.
-- O grant de UPDATE na tabela inteira sobrepunha-se a um revoke por coluna,
-- por isso fica só UPDATE nas colunas que a app realmente altera.
revoke update on public.event_schedules from authenticated, anon;
grant update (confirmed, functions, checked_in_at, checked_out_at) on public.event_schedules to authenticated;
