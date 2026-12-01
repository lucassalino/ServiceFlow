-- O limite de admin/líderes só era imposto no INSERT. Por UPDATE direto (API)
-- um admin podia promover pessoas acima do plano, incl. um 2.º admin.
-- Despromover o admin (OLD.role = 'admin') nunca é escalada e é o 1.º passo
-- de transfer_org_admin (demote → promote), por isso é ignorado aqui.
create or replace function public.enforce_member_role_limit()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare v record;
begin
  if auth.uid() is null then return new; end if;
  if new.role is not distinct from old.role then return new; end if;
  if old.role = 'admin' then return new; end if;

  if new.role = 'admin' then
    select * into v from public.check_plan_limit(new.org_id, 'admin');
    if not v.allowed then
      raise exception 'Limite de administradores do plano atingido';
    end if;
  elsif new.role = 'leader' then
    select * into v from public.check_plan_limit(new.org_id, 'leader');
    if not v.allowed then
      raise exception 'Limite de líderes do plano atingido';
    end if;
  end if;
  return new;
end $$;

revoke execute on function public.enforce_member_role_limit() from public, anon, authenticated;

drop trigger if exists trg_enforce_member_role_limit on public.organization_members;
create trigger trg_enforce_member_role_limit
  before update of role on public.organization_members
  for each row execute function public.enforce_member_role_limit();
