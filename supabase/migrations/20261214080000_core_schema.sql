-- Mehmaaan core schema: multi-tenant (workspace) model for hosts.
-- Every row that belongs to a host carries workspace_id; child rows use composite
-- foreign keys (id, workspace_id) so a row can never point at another tenant's data.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create type public.booking_status as enum
  ('draft','scheduled','sent','partial','submitted','changes','accepted','cancelled');

-- ---------- helpers ----------
create or replace function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

create or replace function private.valid_phone(p text) returns boolean
language sql immutable set search_path = '' as $$
  select p is null or (p ~ '^\+?[0-9][0-9 ()-]{6,22}$' and length(regexp_replace(p, '\D', '', 'g')) between 10 and 15)
$$;

create or replace function private.valid_email(e text) returns boolean
language sql immutable set search_path = '' as $$
  select e is null or (length(e) <= 254 and e ~* '^[a-z0-9._%+''-]+@[a-z0-9.-]+\.[a-z]{2,}$')
$$;

-- Validates a check-in form definition (array of field objects).
create or replace function private.valid_form_fields(f jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare x jsonb; ids text[] := '{}'; o jsonb;
begin
  if f is null or jsonb_typeof(f) <> 'array' or jsonb_array_length(f) > 60 then return false; end if;
  for x in select * from jsonb_array_elements(f) loop
    if jsonb_typeof(x) <> 'object' then return false; end if;
    if jsonb_typeof(x->'id') <> 'string' or length(x->>'id') not between 1 and 40 then return false; end if;
    if (x->>'id') = any(ids) then return false; end if;
    ids := ids || (x->>'id');
    if (x->>'t') is null or (x->>'t') not in ('name','email','phone','whatsapp','gender','age','dob','date','nationality','purpose','address','dropdown','short','para','id','photo','sign','tnc') then return false; end if;
    if jsonb_typeof(x->'l') <> 'string' or length(btrim(x->>'l')) not between 1 and 200 then return false; end if;
    if jsonb_typeof(x->'req') <> 'boolean' then return false; end if;
    if (x->>'sc') not in ('all','lead') then return false; end if;
    if x ? 'o' then
      if jsonb_typeof(x->'o') <> 'array' or jsonb_array_length(x->'o') not between 1 and 50 then return false; end if;
      for o in select * from jsonb_array_elements(x->'o') loop
        if jsonb_typeof(o) <> 'string' or length(btrim(o #>> '{}')) not between 1 and 100 then return false; end if;
      end loop;
    end if;
  end loop;
  return true;
end $$;

-- ---------- workspaces ----------
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  business_type text not null default 'Homestay'
    check (business_type in ('Homestay','Villa','Boutique hotel','Hostel','Serviced apartment','Guesthouse')),
  owner_name text not null check (length(btrim(owner_name)) between 1 and 120),
  phone text check (private.valid_phone(phone)),
  email text check (private.valid_email(email)),
  gstin text check (gstin is null or gstin ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'),
  booking_prefix text not null default 'MH' check (booking_prefix ~ '^[A-Z]{2,4}$'),
  next_booking_no integer not null default 1 check (next_booking_no > 0),
  logo_path text check (logo_path is null or length(logo_path) <= 300),
  retention_never boolean not null default false,
  retention_n integer not null default 30 check (retention_n between 1 and 3650),
  retention_unit text not null default 'd' check (retention_unit in ('d','m','y')),
  plan text not null default 'trial' check (plan in ('trial','starter','growth','business')),
  trial_ends_at timestamptz default (now() + interval '14 days'),
  timezone text not null default 'Asia/Kolkata',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint retention_max_10y check (retention_never or
    retention_n * case retention_unit when 'd' then 1 when 'm' then 30 else 365 end <= 3650)
);
create index workspaces_created_by_idx on public.workspaces(created_by);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner','manager','frontdesk','viewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index workspace_members_user_idx on public.workspace_members(user_id);

-- ---------- forms ----------
create table public.forms (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 80),
  fields jsonb not null default '[]'::jsonb check (private.valid_form_fields(fields)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, workspace_id)
);
create index forms_workspace_idx on public.forms(workspace_id);

-- ---------- properties ----------
create table public.properties (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 120),
  brand text check (brand is null or length(btrim(brand)) between 1 and 120),
  city text not null default '' check (length(city) <= 120),
  address text not null default '' check (length(address) <= 500),
  rooms integer not null default 1 check (rooms between 1 and 1000),
  checkin_time time not null default '14:00',
  checkout_time time not null default '11:00',
  color text not null default '#233f35' check (color ~ '^#[0-9a-fA-F]{6}$'),
  wifi text not null default '' check (length(wifi) <= 200),
  rules text not null default '' check (length(rules) <= 4000),
  welcome text not null default '' check (length(welcome) <= 1000),
  form_id uuid not null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, workspace_id),
  foreign key (form_id, workspace_id) references public.forms(id, workspace_id) on delete restrict
);
create index properties_workspace_idx on public.properties(workspace_id);
create index properties_form_idx on public.properties(form_id, workspace_id);
create unique index properties_active_name_uq on public.properties(workspace_id, lower(btrim(name))) where archived_at is null;

-- ---------- bookings ----------
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  booking_no integer not null,
  property_id uuid not null,
  status public.booking_status not null default 'draft',
  prev_status public.booking_status,
  arrival date not null,
  departure date not null,
  guests_count smallint not null default 1 check (guests_count between 1 and 50),
  source text not null default 'Direct'
    check (source in ('Direct','Airbnb','Booking.com','MakeMyTrip','Agoda','Goibibo','Walk-in','Repeat guest','Other')),
  reference text not null default '' check (length(reference) <= 80),
  amount numeric(12,2) check (amount is null or (amount >= 0 and amount < 100000000)),
  lead_name text not null check (length(btrim(lead_name)) between 1 and 120),
  lead_phone text check (private.valid_phone(lead_phone)),
  lead_email text check (private.valid_email(lead_email)),
  checkin_code text not null unique check (checkin_code ~ '^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{10}$'),
  link_channel text check (link_channel in ('whatsapp','sms','email')),
  link_scheduled_at timestamptz,
  link_sent_at timestamptz,
  changes_message text check (changes_message is null or length(changes_message) between 1 and 2000),
  submitted_at timestamptz,
  accepted_at timestamptz,
  cancelled_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, booking_no),
  unique (id, workspace_id),
  foreign key (property_id, workspace_id) references public.properties(id, workspace_id) on delete restrict,
  constraint stay_dates check (departure > arrival and departure - arrival <= 365),
  constraint has_contact check (lead_phone is not null or lead_email is not null),
  constraint scheduled_has_time check (status <> 'scheduled' or link_scheduled_at is not null),
  constraint cancelled_has_prev check (status <> 'cancelled' or prev_status is not null)
);
create index bookings_ws_arrival_idx on public.bookings(workspace_id, arrival);
create index bookings_ws_status_idx on public.bookings(workspace_id, status);
create index bookings_property_idx on public.bookings(property_id, workspace_id);
create index bookings_ws_phone_idx on public.bookings(workspace_id, (right(regexp_replace(coalesce(lead_phone,''), '\D', '', 'g'), 10)));
create index bookings_created_by_idx on public.bookings(created_by);

-- ---------- checked-in guests ----------
create table public.booking_guests (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null,
  workspace_id uuid not null,
  position smallint not null check (position between 1 and 50),
  is_lead boolean not null default false,
  name text not null check (length(btrim(name)) between 1 and 120),
  gender text check (gender is null or length(gender) between 1 and 100),
  age_group text check (age_group is null or length(age_group) <= 100),
  nationality text check (nationality is null or length(nationality) <= 100),
  purpose text check (purpose is null or length(purpose) <= 100),
  phone text check (private.valid_phone(phone)),
  email text check (private.valid_email(email)),
  doc_type text check (doc_type is null or doc_type in ('Aadhaar','Passport','Driving licence','Voter ID')),
  id_front_path text, id_back_path text, photo_path text, signature_path text,
  docs_deleted_at timestamptz,
  answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) < 32000),
  extra jsonb not null default '{}'::jsonb check (jsonb_typeof(extra) = 'object' and pg_column_size(extra) < 32000),
  terms_accepted_at timestamptz,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (booking_id, position),
  foreign key (booking_id, workspace_id) references public.bookings(id, workspace_id) on delete cascade
);
create unique index booking_guests_one_lead on public.booking_guests(booking_id) where is_lead;
create index booking_guests_ws_idx on public.booking_guests(workspace_id);
create unique index booking_guests_front_uq on public.booking_guests(id_front_path) where id_front_path is not null;
create unique index booking_guests_back_uq on public.booking_guests(id_back_path) where id_back_path is not null;
create unique index booking_guests_photo_uq on public.booking_guests(photo_path) where photo_path is not null;
create unique index booking_guests_sign_uq on public.booking_guests(signature_path) where signature_path is not null;

-- ---------- activity log (append-only) ----------
create table public.booking_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null,
  workspace_id uuid not null,
  at timestamptz not null default now(),
  actor uuid references auth.users(id) on delete set null,
  actor_kind text not null default 'host' check (actor_kind in ('host','guest','system')),
  detail text not null check (length(detail) between 1 and 500),
  foreign key (booking_id, workspace_id) references public.bookings(id, workspace_id) on delete cascade
);
create index booking_events_booking_idx on public.booking_events(booking_id, at);
create index booking_events_ws_idx on public.booking_events(workspace_id);
create index booking_events_actor_idx on public.booking_events(actor);

-- ---------- message templates ----------
create table public.message_templates (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 80),
  kind text not null default 'custom' check (kind in ('invite','reminder','custom')),
  body text not null check (length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index message_templates_ws_idx on public.message_templates(workspace_id);

-- ---------- notification rules ----------
create table public.notification_rules (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null default '' check (length(name) <= 80),
  event text not null check (event in ('submit','fixed','notopen','missing','daily','cancel')),
  enabled boolean not null default true,
  hours integer check (hours is null or hours between 1 and 168),
  days_before integer check (days_before is null or days_before between 1 and 30),
  at_time time,
  channels text[] not null check (cardinality(channels) between 1 and 4 and channels <@ array['whatsapp','sms','email','app']),
  notify_me boolean not null default true,
  also_to text not null default '' check (length(also_to) <= 500),
  message text not null default '' check (length(message) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint has_recipient check (notify_me or length(btrim(also_to)) > 0),
  constraint event_params check (
    (event <> 'notopen' or hours is not null) and
    (event <> 'missing' or (days_before is not null and at_time is not null)) and
    (event <> 'daily' or at_time is not null))
);
create index notification_rules_ws_idx on public.notification_rules(workspace_id);

-- ---------- export log (append-only) ----------
create table public.export_log (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  at timestamptz not null default now(),
  file_name text not null check (length(file_name) between 1 and 200),
  format text not null check (format in ('csv','pdf')),
  row_count integer not null check (row_count >= 0),
  filters jsonb not null default '{}'::jsonb check (jsonb_typeof(filters) = 'object' and pg_column_size(filters) < 4000)
);
create index export_log_ws_idx on public.export_log(workspace_id, at desc);
create index export_log_user_idx on public.export_log(user_id);

-- updated_at triggers
create trigger t_touch before update on public.workspaces for each row execute function private.touch_updated_at();
create trigger t_touch before update on public.forms for each row execute function private.touch_updated_at();
create trigger t_touch before update on public.properties for each row execute function private.touch_updated_at();
create trigger t_touch before update on public.bookings for each row execute function private.touch_updated_at();
create trigger t_touch before update on public.booking_guests for each row execute function private.touch_updated_at();
create trigger t_touch before update on public.message_templates for each row execute function private.touch_updated_at();
create trigger t_touch before update on public.notification_rules for each row execute function private.touch_updated_at();
