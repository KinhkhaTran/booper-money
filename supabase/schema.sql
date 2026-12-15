-- Booper Money — Supabase schema for single-user state sync.
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- Design: one row per user holding the whole app state as jsonb.
-- The app is offline-first; this table is the sync rendezvous, not a
-- relational model. Last-write-wins by state.meta.lastEditAt (client-side).

create table if not exists public.booper_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  state      jsonb not null,
  updated_at timestamptz not null default now()
);

-- Keep updated_at honest on every write (app upsert or morning-job upsert).
create or replace function public.booper_state_touch()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists booper_state_touch on public.booper_state;
create trigger booper_state_touch
  before insert or update on public.booper_state
  for each row execute function public.booper_state_touch();

-- Row Level Security: a signed-in user can only ever see/touch their own row.
-- The anon key in sync.js is public by design; these policies are the lock.
alter table public.booper_state enable row level security;

drop policy if exists "booper_state_select_own" on public.booper_state;
create policy "booper_state_select_own"
  on public.booper_state for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "booper_state_insert_own" on public.booper_state;
create policy "booper_state_insert_own"
  on public.booper_state for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "booper_state_update_own" on public.booper_state;
create policy "booper_state_update_own"
  on public.booper_state for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- No delete policy on purpose: the app never deletes the row.
-- The morning-refresh job writes with the service_role key, which bypasses
-- RLS — that key must only ever live server-side (see docs/supabase-sync.md).
