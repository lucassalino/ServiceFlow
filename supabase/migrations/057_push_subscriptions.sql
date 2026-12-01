-- Assinaturas Web Push (uma por dispositivo/browser).
-- As escritas são feitas por Server Actions com service-role (o mesmo
-- endpoint pode passar de um utilizador para outro no mesmo telemóvel);
-- o utilizador só pode ler e apagar as suas.
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

create index if not exists push_subscriptions_user_id_idx on public.push_subscriptions(user_id);

alter table public.push_subscriptions enable row level security;

create policy "push_subscriptions: own read" on public.push_subscriptions
  for select using (auth.uid() = user_id);
create policy "push_subscriptions: own delete" on public.push_subscriptions
  for delete using (auth.uid() = user_id);
