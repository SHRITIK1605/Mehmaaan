-- Forward-only reconciliation. Apply only after inventory and non-production tests.
-- Retains existing workspace tenancy, property→form FK and all old migration files.
alter table public.forms add column draft_config jsonb;
alter table public.forms add column applies_to_all_properties boolean not null default false;
alter table public.forms add column revision integer not null default 1;
alter table public.forms add column published_version_id uuid;
alter table public.properties alter column form_id drop not null;
alter table public.workspaces add column default_form_id uuid;
alter table public.workspaces add constraint workspace_default_form_fk
 foreign key(default_form_id,id) references public.forms(id,workspace_id) deferrable initially deferred;
create unique index forms_one_all_properties on public.forms(workspace_id) where applies_to_all_properties;

create table public.form_versions (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces(id) on delete restrict,
 form_id uuid not null,
 version integer not null check(version>0),
 config jsonb not null check(jsonb_typeof(config)='object' and pg_column_size(config)<128000),
 published_by uuid references auth.users(id) on delete restrict,
 published_at timestamptz not null default now(),
 legacy_reconstructed boolean not null default false,
 unique(form_id,version), unique(id,workspace_id), unique(id,form_id,workspace_id),
 foreign key(form_id,workspace_id) references public.forms(id,workspace_id) on delete restrict
);
alter table public.forms add constraint forms_published_version_fk
 foreign key(published_version_id,id,workspace_id) references public.form_versions(id,form_id,workspace_id) deferrable initially deferred;
alter table public.bookings add column form_version_id uuid;
alter table public.bookings add column effective_rules jsonb;
alter table public.bookings add column guest_access_revoked_at timestamptz;
alter table public.bookings add column guest_access_expires_at timestamptz;
alter table public.bookings add constraint booking_form_version_fk
 foreign key(form_version_id,workspace_id) references public.form_versions(id,workspace_id);
alter table public.booking_guests add column form_version_id uuid;
alter table public.booking_guests add column effective_rules jsonb;
-- Existing submissions do not have provable historic form snapshots. Preserve and
-- label them instead of falsely asserting an exact historic version.
alter table public.booking_guests add column legacy_unversioned boolean not null default true;
alter table public.booking_guests alter column legacy_unversioned set default false;
alter table public.booking_guests add constraint guest_form_version_fk
 foreign key(form_version_id,workspace_id) references public.form_versions(id,workspace_id);
alter table public.booking_guests add constraint new_guest_requires_version
 check(legacy_unversioned or (form_version_id is not null and effective_rules is not null));
create index bookings_version_idx on public.bookings(form_version_id);
create index booking_guests_version_idx on public.booking_guests(form_version_id);

create function private.can_manage_forms(ws uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.workspace_members where workspace_id=ws and user_id=auth.uid() and role in ('owner','manager'))
$$;
revoke all on function private.can_manage_forms(uuid) from public,anon;
grant execute on function private.can_manage_forms(uuid) to authenticated;
alter table public.form_versions enable row level security;
revoke all on public.form_versions from public,anon,authenticated;
grant select on public.form_versions to authenticated;
create policy versions_read on public.form_versions for select to authenticated using(private.is_member(workspace_id));
create function private.immutable_version() returns trigger language plpgsql set search_path='' as $$
begin raise exception 'published_version_is_immutable' using errcode='P0001'; end $$;
create trigger immutable_version before update or delete on public.form_versions for each row execute function private.immutable_version();

create function private.valid_phase1_config(c jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
declare f jsonb; ids text[]:='{}'; opt jsonb;
begin
 if jsonb_typeof(c) is distinct from 'object' or c->>'schema' is distinct from 'phase1-v1' or pg_column_size(c)>128000 then return false; end if;
 if jsonb_typeof(c->'brandName') is distinct from 'string' or length(btrim(c->>'brandName')) not between 1 and 120
 or jsonb_typeof(c->'headline') is distinct from 'string' or length(btrim(c->>'headline')) not between 1 and 300
 or jsonb_typeof(c->'intro') is distinct from 'string' or length(c->>'intro')>4000
 or (c->>'accent') is null or c->>'accent' !~ '^#[0-9a-fA-F]{6}$'
 or jsonb_typeof(c->'fields') is distinct from 'array' then return false; end if;
 if jsonb_array_length(c->'fields') not between 1 and 60 then return false; end if;
 for f in select * from jsonb_array_elements(c->'fields') loop
  if jsonb_typeof(f) is distinct from 'object' or jsonb_typeof(f->'id') is distinct from 'string' or length(f->>'id') not between 1 and 80 or (f->>'id')=any(ids) then return false; end if;
  ids:=ids||(f->>'id');
  if jsonb_typeof(f->'label') is distinct from 'string' or length(btrim(f->>'label')) not between 1 and 200
  or coalesce(f->>'type','') not in ('text','textarea','select','date','phone','checkbox','file','camera','rules','signature')
  or coalesce(f->>'section','') not in ('personal','stay','contact','identity','rules')
  or coalesce(f->>'forRole','') not in ('lead','all') or jsonb_typeof(f->'required') is distinct from 'boolean' then return false; end if;
  if f?'help' and (jsonb_typeof(f->'help') is distinct from 'string' or length(f->>'help')>1000) then return false; end if;
  if f?'placeholder' and (jsonb_typeof(f->'placeholder') is distinct from 'string' or length(f->>'placeholder')>300) then return false; end if;
  if f->>'type'='select' and (jsonb_typeof(f->'options') is distinct from 'array') then return false; end if;
  if f?'options' then
   if jsonb_typeof(f->'options') is distinct from 'array' then return false; end if;
   if jsonb_array_length(f->'options') not between 1 and 50 then return false; end if;
   for opt in select * from jsonb_array_elements(f->'options') loop
    if jsonb_typeof(opt) is distinct from 'string' or length(btrim(opt#>>'{}')) not between 1 and 200 then return false; end if;
   end loop;
  end if;
  if f?'rules' then
   if jsonb_typeof(f->'rules') is distinct from 'array' then return false; end if;
   if jsonb_array_length(f->'rules')>50 then return false; end if;
   for opt in select * from jsonb_array_elements(f->'rules') loop
    if jsonb_typeof(opt) is distinct from 'string' or length(opt#>>'{}')>1000 then return false; end if;
   end loop;
  end if;
 end loop;
 return true;
end $$;
alter table public.forms add constraint phase1_draft_valid check(draft_config is null or private.valid_phase1_config(draft_config));

-- Reconstruct current definitions only. No historical guest row is backfilled as
-- though this were its original form; legacy_unversioned remains explicit.
insert into public.form_versions(workspace_id,form_id,version,config,legacy_reconstructed)
 select f.workspace_id,f.id,1,jsonb_build_object('schema','legacy-v1','fields',f.fields),true from public.forms f;
update public.forms f set published_version_id=v.id from public.form_versions v where v.form_id=f.id;
update public.workspaces w set default_form_id=(select f.id from public.forms f where f.workspace_id=w.id order by f.created_at,f.id limit 1);

create function private.assignment_guard() returns trigger
language plpgsql security definer set search_path='' as $$
declare ws uuid; conflicting text;
begin
 ws:=new.workspace_id;
 -- Serialize assignment/default writes, including changes made outside RPCs.
 perform 1 from public.workspaces where id=ws for update;
 if tg_table_name='forms' then
  if new.applies_to_all_properties then
  select string_agg(p.name,', ') into conflicting from public.properties p
   where p.workspace_id=ws and p.form_id is not null and p.form_id<>new.id;
  end if;
 elsif tg_table_name='properties' then
  if new.form_id is not null then
  select f.name into conflicting from public.forms f where f.workspace_id=ws and f.applies_to_all_properties and f.id<>new.form_id;
  end if;
 end if;
 if conflicting is not null then raise exception 'form_assignment_conflict:%',conflicting using errcode='P0001'; end if;
 return new;
end $$;
create trigger forms_assignment_guard before insert or update on public.forms for each row execute function private.assignment_guard();
create trigger properties_assignment_guard before insert or update of form_id on public.properties for each row execute function private.assignment_guard();

create function private.default_form_on_insert() returns trigger
language plpgsql security definer set search_path='' as $$
begin update public.workspaces set default_form_id=new.id where id=new.workspace_id and default_form_id is null; return new; end $$;
create trigger default_form_on_insert after insert on public.forms for each row execute function private.default_form_on_insert();
create function private.default_form_guard() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.default_form_id is null and exists(select 1 from public.forms where workspace_id=new.id) then raise exception 'default_form_required'; end if;
 return new;
end $$;
create trigger default_form_guard before update of default_form_id on public.workspaces for each row execute function private.default_form_guard();

create function private.resolve_form(ws uuid,prop uuid) returns uuid
language plpgsql stable security definer set search_path='' as $$
declare explicit_id uuid; all_id uuid; default_id uuid;
begin
 select p.form_id,w.default_form_id into explicit_id,default_id from public.properties p join public.workspaces w on w.id=p.workspace_id
  where p.id=prop and p.workspace_id=ws;
 if not found then return null; end if;
 select id into all_id from public.forms where workspace_id=ws and applies_to_all_properties;
 if explicit_id is not null and all_id is not null and explicit_id<>all_id then raise exception 'form_assignment_conflict'; end if;
 return coalesce(explicit_id,all_id,default_id);
end $$;

-- Draft edits never mutate published definitions. Optimistic revisions prevent
-- lost edits; one workspace lock makes selection/all/default operations atomic.
revoke insert,update,delete on public.forms from authenticated;
create function public.form_save(p_workspace uuid,p_id uuid,p_name text,p_config jsonb,p_all boolean,p_properties uuid[],p_expected_revision integer default null)
returns public.forms language plpgsql security definer set search_path='' as $$
declare f public.forms; existing boolean;
begin
 if not private.can_manage_forms(p_workspace) then raise exception 'not_authorized' using errcode='42501'; end if;
 perform 1 from public.workspaces where id=p_workspace for update;
 if not private.valid_phase1_config(p_config) then raise exception 'invalid_form_config'; end if;
 if p_all is null or p_properties is null then raise exception 'assignment_required'; end if;
 if exists(select 1 from unnest(p_properties) x where x is null or not exists(select 1 from public.properties where id=x and workspace_id=p_workspace)) then raise exception 'property_not_found'; end if;
 select * into f from public.forms where id=p_id and workspace_id=p_workspace for update; existing:=found;
 if not existing and exists(select 1 from public.forms where id=p_id) then raise exception 'form_not_found'; end if;
 if existing and (p_expected_revision is null or f.revision<>p_expected_revision) then raise exception 'stale_form_revision'; end if;
 if not existing and p_expected_revision is not null then raise exception 'form_not_found'; end if;
 if exists(select 1 from public.properties where workspace_id=p_workspace and id=any(p_properties) and form_id is not null and form_id<>p_id) then raise exception 'property_already_assigned'; end if;
 if not existing then
  insert into public.forms(id,workspace_id,name,fields,draft_config,applies_to_all_properties)
   values(p_id,p_workspace,p_name,'[]',p_config,p_all) returning * into f;
 else
  update public.forms set name=p_name,draft_config=p_config,applies_to_all_properties=p_all,revision=revision+1 where id=p_id returning * into f;
 end if;
 update public.properties set form_id=null where workspace_id=p_workspace and form_id=p_id and (p_all or not(id=any(p_properties)));
 if not p_all then update public.properties set form_id=p_id where workspace_id=p_workspace and id=any(p_properties); end if;
 return f;
end $$;
revoke all on function public.form_save(uuid,uuid,text,jsonb,boolean,uuid[],integer) from public,anon;
grant execute on function public.form_save(uuid,uuid,text,jsonb,boolean,uuid[],integer) to authenticated;

create function public.form_publish(p_workspace uuid,p_form uuid,p_expected_revision integer) returns public.form_versions
language plpgsql security definer set search_path='' as $$
declare f public.forms; v public.form_versions; snapshot_config jsonb;
begin
 if not private.can_manage_forms(p_workspace) then raise exception 'not_authorized' using errcode='42501'; end if;
 perform 1 from public.workspaces where id=p_workspace for update;
 select * into f from public.forms where id=p_form and workspace_id=p_workspace for update;
 if not found then raise exception 'form_not_found'; end if;
 if f.revision is distinct from p_expected_revision then raise exception 'stale_form_revision'; end if;
 snapshot_config:=coalesce(f.draft_config,jsonb_build_object('schema','legacy-v1','fields',f.fields));
 select * into v from public.form_versions where id=f.published_version_id and workspace_id=p_workspace and config=snapshot_config;
 if found then return v;end if; -- Retry-safe publication when content is unchanged.
 insert into public.form_versions(workspace_id,form_id,version,config,published_by)
  select p_workspace,p_form,coalesce(max(version),0)+1,snapshot_config,auth.uid() from public.form_versions where form_id=p_form returning * into v;
 update public.forms set published_version_id=v.id where id=p_form;
 return v;
end $$;
revoke all on function public.form_publish(uuid,uuid,integer) from public,anon;
grant execute on function public.form_publish(uuid,uuid,integer) to authenticated;
create function public.form_set_default(p_workspace uuid,p_form uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not private.can_manage_forms(p_workspace) then raise exception 'not_authorized' using errcode='42501'; end if;
 perform 1 from public.workspaces where id=p_workspace for update;
 if not exists(select 1 from public.forms where id=p_form and workspace_id=p_workspace) then raise exception 'form_not_found'; end if;
 update public.workspaces set default_form_id=p_form where id=p_workspace;
end $$;
revoke all on function public.form_set_default(uuid,uuid) from public,anon;
grant execute on function public.form_set_default(uuid,uuid) to authenticated;
create function public.form_delete(p_workspace uuid,p_form uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not private.can_manage_forms(p_workspace) then raise exception 'not_authorized' using errcode='42501'; end if;
 perform 1 from public.workspaces where id=p_workspace for update;
 if exists(select 1 from public.workspaces where id=p_workspace and default_form_id=p_form) then raise exception 'replace_default_first'; end if;
 if exists(select 1 from public.forms where id=p_form and workspace_id=p_workspace and applies_to_all_properties)
 or exists(select 1 from public.properties where form_id=p_form and workspace_id=p_workspace) then raise exception 'remove_assignments_first'; end if;
 if exists(select 1 from public.form_versions where form_id=p_form and workspace_id=p_workspace) then raise exception 'published_form_must_be_retained'; end if;
 delete from public.forms where id=p_form and workspace_id=p_workspace;
 if not found then raise exception 'form_not_found'; end if;
end $$;
revoke all on function public.form_delete(uuid,uuid) from public,anon;
grant execute on function public.form_delete(uuid,uuid) to authenticated;

-- Existing onboarding remains authoritative; publish the initial legacy form so
-- old integrations continue to work while the canonical form builder is adopted.
alter function public.create_workspace(jsonb) rename to create_workspace_legacy;
revoke all on function public.create_workspace_legacy(jsonb) from public,anon,authenticated;
create function public.create_workspace(p jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare ws uuid; f public.forms;
begin
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 ws:=public.create_workspace_legacy(p);
 for f in select * from public.forms where workspace_id=ws and published_version_id is null loop perform public.form_publish(ws,f.id,f.revision); end loop;
 return ws;
end $$;
revoke all on function public.create_workspace(jsonb) from public,anon;
grant execute on function public.create_workspace(jsonb) to authenticated;

create function private.rules_snapshot(c jsonb, property_rules text) returns jsonb
language plpgsql immutable set search_path='' as $$
declare f jsonb; out_rules jsonb:='{}'; rules jsonb;
begin
 for f in select * from jsonb_array_elements(c->'fields') loop
  if f->>'type'='rules' or f->>'t'='tnc' then
   rules:=case when length(btrim(coalesce(property_rules,'')))>0 then to_jsonb(regexp_split_to_array(property_rules,E'\n')) else coalesce(f->'rules','[]') end;
   out_rules:=out_rules||jsonb_build_object(f->>'id',rules);
  end if;
 end loop;
 return out_rules;
end $$;
create or replace function private.checkin_open(b public.bookings) returns boolean
language sql stable set search_path='' as $$
 select b.status not in ('accepted','cancelled') and b.departure>=private.today_ist()
  and b.guest_access_revoked_at is null and (b.guest_access_expires_at is null or b.guest_access_expires_at>now())
$$;
create function private.pin_booking_form(p_code text) returns public.bookings
language plpgsql security definer set search_path='' as $$
declare b public.bookings; fid uuid; v public.form_versions; prop public.properties;
begin
 if not coalesce(private.valid_code(p_code),false) then raise exception 'invalid_link'; end if;
 select * into b from public.bookings where checkin_code=p_code;
 if not found then raise exception 'invalid_link';end if;
 perform 1 from public.workspaces where id=b.workspace_id for update;
 select * into b from public.bookings where checkin_code=p_code for update;
 if not found or b.guest_access_revoked_at is not null or b.guest_access_expires_at<=now() then raise exception 'invalid_link'; end if;
 if b.form_version_id is null then
  select * into prop from public.properties where id=b.property_id and workspace_id=b.workspace_id;
  -- Lock workspace in all assignment/session operations before selecting a version.
  perform 1 from public.workspaces where id=b.workspace_id for update;
  fid:=private.resolve_form(b.workspace_id,b.property_id);
  select v1.* into v from public.forms f join public.form_versions v1 on v1.id=f.published_version_id and v1.workspace_id=f.workspace_id
   where f.id=fid and f.workspace_id=b.workspace_id;
  if not found then raise exception 'published_form_unavailable'; end if;
  update public.bookings set form_version_id=v.id,effective_rules=private.rules_snapshot(v.config,prop.rules) where id=b.id returning * into b;
 end if;
 return b;
end $$;
create function private.booking_snapshot_guard() returns trigger language plpgsql set search_path='' as $$
begin
 if old.form_version_id is not null and (new.form_version_id is distinct from old.form_version_id or new.effective_rules is distinct from old.effective_rules or new.property_id<>old.property_id) then raise exception 'checkin_snapshot_is_pinned'; end if;
 return new;
end $$;
create trigger booking_snapshot_guard before update on public.bookings for each row execute function private.booking_snapshot_guard();
create function private.guest_snapshot_guard() returns trigger language plpgsql security definer set search_path='' as $$
declare b public.bookings;
begin
 if tg_op='INSERT' then
  select * into b from public.bookings where id=new.booking_id and workspace_id=new.workspace_id;
  if not found or b.form_version_id is null then raise exception 'checkin_snapshot_required'; end if;
  new.form_version_id:=b.form_version_id; new.effective_rules:=b.effective_rules;new.legacy_unversioned:=false;
 elsif new.form_version_id is distinct from old.form_version_id or new.effective_rules is distinct from old.effective_rules or new.legacy_unversioned<>old.legacy_unversioned then raise exception 'submission_snapshot_is_immutable';
 end if;
 return new;
end $$;
create trigger guest_snapshot_guard before insert or update on public.booking_guests for each row execute function private.guest_snapshot_guard();
create or replace function private.checkin_parse_legacy(b public.bookings, is_lead boolean, p_data jsonb, docs_only boolean default false)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  fields jsonb; fld jsonb; t text; v text; ans jsonb := coalesce(p_data->'answers', '{}'::jsonb);
  out_answers jsonb := '{}'::jsonb; extra jsonb := '{}'::jsonb; r jsonb := '{}'::jsonb;
  doc text := nullif(p_data->>'doc_type', ''); nat text; req boolean;
  need_front boolean := false; need_back boolean := false; need_photo boolean := false; need_sign boolean := false; need_tnc boolean := false;
  has_id boolean := false; has_photo boolean := false; has_sign boolean := false; k text; pth text;
begin
  if jsonb_typeof(ans) <> 'object' then raise exception 'invalid_data' using errcode = 'P0001'; end if;
  select v.config->'fields' into fields from public.form_versions v where v.id = b.form_version_id and v.workspace_id = b.workspace_id;
  for fld in select * from jsonb_array_elements(fields) loop
    if fld->>'sc' = 'lead' and not is_lead then continue; end if;
    t := fld->>'t'; req := (fld->>'req')::boolean;
    if t = 'id' then has_id := true; need_front := need_front or req; continue; end if;
    if t = 'photo' then has_photo := true; need_photo := need_photo or req; continue; end if;
    if t = 'sign' then has_sign := true; need_sign := need_sign or req; continue; end if;
    if t = 'tnc' then need_tnc := need_tnc or req; continue; end if;
    if docs_only then continue; end if;
    v := nullif(btrim(ans->>(fld->>'id')), '');
    if v is null then
      if req then raise exception 'missing_field:%', fld->>'id' using errcode = 'P0001'; end if;
      continue;
    end if;
    if length(v) > 1000 then raise exception 'too_long:%', fld->>'id' using errcode = 'P0001'; end if;
    if fld ? 'o' and t in ('gender','age','nationality','purpose','dropdown') and not ((fld->'o') ? v) then
      raise exception 'invalid_option:%', fld->>'id' using errcode = 'P0001'; end if;
    if t = 'email' then v := lower(v); if not private.valid_email(v) then raise exception 'invalid_email:%', fld->>'id' using errcode = 'P0001'; end if; end if;
    if t in ('phone','whatsapp') and not private.valid_phone(v) then raise exception 'invalid_phone:%', fld->>'id' using errcode = 'P0001'; end if;
    if t in ('dob','date') then
      if v !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'invalid_date:%', fld->>'id' using errcode = 'P0001'; end if;
      begin perform v::date; exception when others then raise exception 'invalid_date:%', fld->>'id' using errcode = 'P0001'; end;
      if t = 'dob' and (v::date > private.today_ist() or v::date < date '1900-01-01') then raise exception 'invalid_date:%', fld->>'id' using errcode = 'P0001'; end if;
    end if;
    out_answers := out_answers || jsonb_build_object(fld->>'id', v);
    case t
      when 'name' then r := r || jsonb_build_object('name', v);
      when 'gender' then r := r || jsonb_build_object('gender', v);
      when 'age' then r := r || jsonb_build_object('age_group', v);
      when 'nationality' then r := r || jsonb_build_object('nationality', v);
      when 'purpose' then r := r || jsonb_build_object('purpose', v);
      when 'phone' then r := r || jsonb_build_object('phone', v);
      when 'email' then r := r || jsonb_build_object('email', v);
      else extra := extra || jsonb_build_object(left(fld->>'l', 200), v);
    end case;
  end loop;

  nat := coalesce(p_data->>'nationality', r->>'nationality', 'Indian');
  if has_id then
    if doc is not null and doc not in ('Aadhaar','Passport','Driving licence','Voter ID') then raise exception 'invalid_doc_type' using errcode = 'P0001'; end if;
    if need_front and doc is null and not docs_only then raise exception 'missing_doc_type' using errcode = 'P0001'; end if;
    need_back := need_front and not (doc = 'Passport' and nat = 'Indian');
    if doc is not null then r := r || jsonb_build_object('doc_type', doc); end if;
  end if;
  foreach k in array array['front','back','photo','sign'] loop
    pth := nullif(p_data->>k, '');
    if pth is not null then
      if (k in ('front','back') and not has_id) or (k = 'photo' and not has_photo) or (k = 'sign' and not has_sign) then
        raise exception 'unexpected_file:%', k using errcode = 'P0001'; end if;
      if not private.upload_ok(b.checkin_code, pth) then raise exception 'invalid_file:%', k using errcode = 'P0001'; end if;
      r := r || jsonb_build_object(k, pth);
    elsif not docs_only and ((k = 'front' and need_front) or (k = 'back' and need_back) or (k = 'photo' and need_photo) or (k = 'sign' and need_sign)) then
      raise exception 'missing_file:%', k using errcode = 'P0001';
    end if;
  end loop;
  if not docs_only and need_tnc and coalesce((p_data->>'tnc')::boolean, false) is not true then
    raise exception 'terms_not_accepted' using errcode = 'P0001'; end if;
  return r || jsonb_build_object('answers', out_answers, 'extra', extra, 'tnc', need_tnc or coalesce((p_data->>'tnc')::boolean, false));
end $$;

create or replace function private.checkin_parse(b public.bookings,is_lead boolean,p_data jsonb,docs_only boolean default false)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare c jsonb; f jsonb; a jsonb:=coalesce(p_data->'answers','{}'); out_a jsonb:='{}'; r jsonb:='{}'; x text; value text; required boolean; slot text;
begin
 select config into c from public.form_versions where id=b.form_version_id and workspace_id=b.workspace_id;
 if c is null then raise exception 'published_form_unavailable'; end if;
 if c->>'schema'='legacy-v1' then return private.checkin_parse_legacy(b,is_lead,p_data,docs_only); end if;
 if jsonb_typeof(a) is distinct from 'object' or pg_column_size(a)>=32000 then raise exception 'invalid_answers'; end if;
 for f in select * from jsonb_array_elements(c->'fields') loop
  if f->>'forRole'='lead' and not is_lead then continue; end if;
  x:=f->>'id';required:=(f->>'required')::boolean;
  if docs_only and f->>'type' not in ('file','camera','signature') then continue; end if;
  if f->>'type' in ('file','camera','signature') then
   slot:=case x when 'aadhaarFront' then 'front' when 'aadhaarBack' then 'back' when 'livePhoto' then 'photo' when 'signature' then 'sign' else x end;
   value:=nullif(coalesce(p_data->>slot,a->>x),'');
   if value is null then if required and not docs_only then raise exception 'missing_file:%',x; end if;continue;end if;
   if not private.upload_ok(b.checkin_code,value) then raise exception 'invalid_file:%',x; end if;
   out_a:=out_a||jsonb_build_object(x,value);
   r:=r||jsonb_build_object(slot,value);continue;
  end if;
  if a?x and jsonb_typeof(a->x) not in ('string','boolean') then raise exception 'invalid_value:%',x; end if;
  value:=nullif(btrim(a->>x),'');
  if f->>'type'='rules' then
   if required and value is distinct from 'accepted' then raise exception 'rules_not_accepted:%',x; end if;
   if value='accepted' then r:=r||'{"tnc":true}';end if;
  elsif f->>'type'='checkbox' then
   if required and coalesce(value,'') not in ('true','yes','accepted') then raise exception 'missing_field:%',x;end if;
  elsif value is null then
   if required then raise exception 'missing_field:%',x;end if;continue;
  end if;
  if length(value)>4000 then raise exception 'too_long:%',x;end if;
  if f->>'type'='select' and value is not null and not((f->'options')?value) then raise exception 'invalid_option:%',x;end if;
  if f->>'type'='phone' and value is not null and not private.valid_phone(value) then raise exception 'invalid_phone:%',x;end if;
  if f->>'type'='date' and value is not null then
   if value!~'^\d{4}-\d{2}-\d{2}$' then raise exception 'invalid_date:%',x;end if;
   begin perform value::date;exception when others then raise exception 'invalid_date:%',x;end;
  end if;
  if x in ('arrival','departure') and value is not null and value<>(case x when 'arrival' then b.arrival::text else b.departure::text end) then raise exception 'booking_dates_are_locked';end if;
  if value is not null then out_a:=out_a||jsonb_build_object(x,value);end if;
  if x in ('gender','nationality','purpose','phone','email') then r:=r||jsonb_build_object(x,value);
  elsif x='ageGroup' then r:=r||jsonb_build_object('age_group',value);end if;
 end loop;
 if out_a?'firstName' or out_a?'lastName' then r:=r||jsonb_build_object('name',btrim(coalesce(out_a->>'firstName','')||' '||coalesce(out_a->>'lastName','')));end if;
 return r||jsonb_build_object('answers',out_a,'extra','{}'::jsonb,'tnc',coalesce((r->>'tnc')::boolean,false),'doc_type',p_data->>'doc_type');
end $$;

-- Preserve original RPC implementations but remove their public capability.
-- Wrappers pin/reuse exact versions and enforce revocation/expiry for every call.
alter function public.checkin_get(text) rename to checkin_get_legacy;
alter function public.checkin_submit(text,jsonb) rename to checkin_submit_legacy;
alter function public.checkin_update_docs(text,uuid,jsonb) rename to checkin_update_docs_legacy;
alter function public.checkin_finish_fixes(text) rename to checkin_finish_fixes_legacy;
revoke all on function public.checkin_get_legacy(text),public.checkin_submit_legacy(text,jsonb),public.checkin_update_docs_legacy(text,uuid,jsonb),public.checkin_finish_fixes_legacy(text) from public,anon,authenticated;
create function public.checkin_get(p_code text) returns jsonb language plpgsql security definer set search_path='' as $$
declare b public.bookings; payload jsonb; c jsonb;
begin
 if not coalesce(private.valid_code(p_code),false) then return null;end if;
 if not exists(select 1 from public.bookings where checkin_code=p_code and guest_access_revoked_at is null and (guest_access_expires_at is null or guest_access_expires_at>now())) then return null;end if;
 if exists(select 1 from public.bookings where checkin_code=p_code and status='cancelled') then return public.checkin_get_legacy(p_code);end if;
 b:=private.pin_booking_form(p_code);
 payload:=public.checkin_get_legacy(p_code);
 if b.status='cancelled' then return payload;end if;
 select config into c from public.form_versions where id=b.form_version_id and workspace_id=b.workspace_id;
 return payload||jsonb_build_object('fields',c->'fields','form',c,'form_version_id',b.form_version_id,'rules_by_field',b.effective_rules);
end $$;
create function public.checkin_submit(p_code text,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare b public.bookings;
begin b:=private.pin_booking_form(p_code);return public.checkin_submit_legacy(p_code,p_data);end $$;
create function public.checkin_update_docs(p_code text,p_guest uuid,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare b public.bookings; g public.booking_guests;
begin
 b:=private.pin_booking_form(p_code);
 select * into g from public.booking_guests where id=p_guest and booking_id=b.id and workspace_id=b.workspace_id;
 if not found then raise exception 'guest_not_found';end if;
 if g.legacy_unversioned then raise exception 'legacy_submission_requires_host_review';end if;
 return public.checkin_update_docs_legacy(p_code,p_guest,p_data);
end $$;
create function public.checkin_finish_fixes(p_code text) returns jsonb language plpgsql security definer set search_path='' as $$
declare b public.bookings;
begin
 b:=private.pin_booking_form(p_code);
 if not private.checkin_open(b) then raise exception 'checkin_closed';end if;
 return public.checkin_finish_fixes_legacy(p_code);
end $$;
revoke all on function public.checkin_get(text),public.checkin_submit(text,jsonb),public.checkin_update_docs(text,uuid,jsonb),public.checkin_finish_fixes(text) from public;
grant execute on function public.checkin_get(text),public.checkin_submit(text,jsonb),public.checkin_update_docs(text,uuid,jsonb),public.checkin_finish_fixes(text) to anon,authenticated;

-- Public grants on functions otherwise default to PUBLIC: private definer helpers
-- are never independently callable guest capabilities.
revoke all on function private.assignment_guard(),private.default_form_on_insert(),private.default_form_guard(),private.resolve_form(uuid,uuid),private.pin_booking_form(text),private.booking_snapshot_guard(),private.guest_snapshot_guard(),private.checkin_parse_legacy(public.bookings,boolean,jsonb,boolean),private.checkin_parse(public.bookings,boolean,jsonb,boolean) from public,anon,authenticated;
