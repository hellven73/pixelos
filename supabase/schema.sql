-- Apply only to a dedicated PixelOS project. Never reuse PixelMail's private schema.
create table if not exists public.pixelos_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null check (octet_length(payload::text) <= 8388608),
  updated_at timestamptz not null default now()
);
alter table public.pixelos_workspaces enable row level security;
revoke all on public.pixelos_workspaces from anon;
grant select, insert, update, delete on public.pixelos_workspaces to authenticated;
create policy "Read own workspace" on public.pixelos_workspaces for select to authenticated using ((select auth.uid()) = user_id);
create policy "Create own workspace" on public.pixelos_workspaces for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own workspace" on public.pixelos_workspaces for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own workspace" on public.pixelos_workspaces for delete to authenticated using ((select auth.uid()) = user_id);
