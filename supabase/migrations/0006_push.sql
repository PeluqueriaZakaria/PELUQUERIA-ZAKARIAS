create extension if not exists pg_net with schema extensions;

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);
create index push_subscriptions_profile_idx on public.push_subscriptions (profile_id);
alter table public.push_subscriptions enable row level security;
create policy push_own_select on public.push_subscriptions for select to authenticated using (profile_id = (select auth.uid()));
create policy push_own_insert on public.push_subscriptions for insert to authenticated with check (profile_id = (select auth.uid()) and (select public.is_staff()));
create policy push_own_delete on public.push_subscriptions for delete to authenticated using (profile_id = (select auth.uid()));

-- Claves privadas del servidor (VAPID). Sin políticas: solo las lee la función con la clave de servicio.
create table public.private_config (
  key text primary key,
  value text not null
);
alter table public.private_config enable row level security;

create or replace function public.notify_owner_push()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.audience = 'owner' and new.status = 'pending' then
    perform net.http_post(
      url := 'https://atowbtumvzkbebucufbt.supabase.co/functions/v1/push',
      body := '{}'::jsonb,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0b3didHVtdnprYmVidWN1ZmJ0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5MTA5NzgsImV4cCI6MjExMjQ4Njk3OH0.1ODqxD4TWyVEbnsUAoVZkK-GaTjZVSChx-aWBCI7J7o'
      )
    );
  end if;
  return new;
end $$;
revoke execute on function public.notify_owner_push() from public, anon, authenticated;

create trigger notifications_owner_push after insert on public.notifications
  for each row execute function public.notify_owner_push();
