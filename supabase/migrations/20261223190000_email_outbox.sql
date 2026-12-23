-- Forward-only foundation. DO NOT APPLY until live migration inventory and the
-- unchanged baseline suite have been verified on an approved non-production DB.
-- Intentionally not connected to booking triggers or public enqueue endpoints yet.
create table public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  booking_id uuid,
  event_key text not null check (length(event_key) between 1 and 200),
  kind text not null check (kind in ('welcome','booking_confirmation','checkin_invitation','guest_reminder','guest_submission','host_review','correction_request')),
  -- Render and freeze sender, recipient, subject, HTML and text before enqueuing.
  -- A retry must never produce different bytes under the same provider key.
  envelope jsonb not null check (jsonb_typeof(envelope) = 'object' and pg_column_size(envelope) < 64000),
  status text not null default 'queued' check (status in ('queued','processing','accepted','failed','needs_review')),
  available_at timestamptz not null default now(),
  first_attempt_at timestamptz,
  attempts integer not null default 0 check (attempts >= 0),
  lease_token uuid,
  lease_until timestamptz,
  provider_id text,
  accepted_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, event_key),
  foreign key (booking_id, workspace_id) references public.bookings(id, workspace_id) on delete restrict,
  check ((status = 'processing') = (lease_token is not null and lease_until is not null)),
  check ((status = 'accepted') = (provider_id is not null and accepted_at is not null))
);
create index email_outbox_ready_idx on public.email_outbox(available_at, created_at)
  where status in ('queued','processing');
create index email_outbox_workspace_idx on public.email_outbox(workspace_id, created_at desc);
alter table public.email_outbox enable row level security;
revoke all on public.email_outbox from public, anon, authenticated;
grant select (id, workspace_id, booking_id, event_key, kind, status, attempts, provider_id, accepted_at, last_error, created_at, updated_at)
  on public.email_outbox to authenticated;
create policy email_outbox_member_read on public.email_outbox for select to authenticated
  using (private.is_member(workspace_id));
grant all on public.email_outbox to service_role;

create function private.email_outbox_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (new.id, new.workspace_id, new.booking_id, new.event_key, new.kind, new.envelope, new.created_at)
    is distinct from (old.id, old.workspace_id, old.booking_id, old.event_key, old.kind, old.envelope, old.created_at) then
    raise exception 'immutable_email_payload' using errcode = 'P0001';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger email_outbox_guard before update on public.email_outbox
  for each row execute function private.email_outbox_guard();

-- Only trusted server transactions enqueue; no guest or host client may enqueue
-- arbitrary recipients. Future booking/auth hooks must validate tenant/recipient
-- and insert with ON CONFLICT (workspace_id,event_key) DO NOTHING atomically.
create function public.email_claim(p_limit integer default 3) returns setof public.email_outbox
language plpgsql security definer set search_path = '' as $$
begin
  -- Resend deduplication expires at 24h. Stop automatic retries early; a timeout
  -- or lost acknowledgement beyond that window needs provider reconciliation.
  update public.email_outbox
     set status = 'needs_review', last_error = 'retry_window_or_attempts_exhausted', lease_token = null, lease_until = null
   where status in ('queued','processing')
     and (lease_until is null or lease_until < now())
     and (first_attempt_at <= now() - interval '23 hours' or attempts >= 8);
  return query
  with ready as (
    select e.id from public.email_outbox e
     where (e.status = 'queued' and e.available_at <= now())
        or (e.status = 'processing' and e.lease_until < now())
     order by e.available_at, e.created_at
     for update skip locked limit least(greatest(coalesce(p_limit, 3), 1), 3)
  )
  update public.email_outbox e set status = 'processing', attempts = e.attempts + 1,
    first_attempt_at = coalesce(e.first_attempt_at, now()), lease_token = gen_random_uuid(), lease_until = now() + interval '5 minutes'
   from ready where e.id = ready.id returning e.*;
end $$;
revoke all on function public.email_claim(integer) from public, anon, authenticated;
grant execute on function public.email_claim(integer) to service_role;

create function public.email_complete(p_id uuid, p_lease uuid, p_provider_id text, p_retry boolean, p_error text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare e public.email_outbox; target text;
begin
  select * into e from public.email_outbox where id = p_id for update;
  if not found or e.status <> 'processing' or e.lease_token is distinct from p_lease or e.lease_until < now() then
    raise exception 'stale_email_lease' using errcode = 'P0001';
  end if;
  if p_provider_id is not null then
    if length(p_provider_id) not between 1 and 200 then raise exception 'invalid_provider_id'; end if;
    target := 'accepted';
  elsif p_retry and e.attempts < 8 and e.first_attempt_at > now() - interval '23 hours' then target := 'queued';
  elsif p_retry then target := 'needs_review';
  else target := 'failed'; end if;
  update public.email_outbox set status = target, provider_id = p_provider_id,
    accepted_at = case when target = 'accepted' then now() end,
    available_at = case when target = 'queued' then now() + make_interval(secs => least(3600, 30 * power(2, e.attempts)::integer)) else available_at end,
    last_error = case when target = 'accepted' then null else left(p_error, 120) end,
    lease_token = null, lease_until = null where id = e.id;
  return jsonb_build_object('status', target);
end $$;
revoke all on function public.email_complete(uuid, uuid, text, boolean, text) from public, anon, authenticated;
grant execute on function public.email_complete(uuid, uuid, text, boolean, text) to service_role;
