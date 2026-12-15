-- Saved filters and other per-user UI preferences.
-- One row per user per workspace. The app reads it on sign-in and upserts it
-- whenever the user applies filters on Bookings, Guests or Feedback.
-- Relative date presets are stored as keys (e.g. "d3" = next 3 days), not dates,
-- so they stay relative when the user comes back.
-- Not applied yet: the database integration is paused.

create table public.user_preferences (
  user_id      uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  filters      jsonb not null default '{}'::jsonb,  -- {"bookings":{...},"guests":{...},"feedback":{...}}
  updated_at   timestamptz not null default now(),
  primary key (user_id, workspace_id)
);

alter table public.user_preferences enable row level security;

-- A user sees and changes only their own preferences, and only in workspaces they belong to.
create policy prefs_select on public.user_preferences for select to authenticated
  using (user_id = (select auth.uid()));
create policy prefs_insert on public.user_preferences for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_member(workspace_id));
create policy prefs_update on public.user_preferences for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and private.is_member(workspace_id));
create policy prefs_delete on public.user_preferences for delete to authenticated
  using (user_id = (select auth.uid()));

create or replace function private.touch_user_preferences() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

create trigger user_preferences_touch before update on public.user_preferences
  for each row execute function private.touch_user_preferences();
