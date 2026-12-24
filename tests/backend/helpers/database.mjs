import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { readFile } from 'node:fs/promises';
export async function sqlFile(path) { return readFile(new URL('../../../'+path,import.meta.url),'utf8'); }
export async function createDatabase({original=true} = {}) {
  const db = new PGlite({extensions:{pgcrypto}});
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema storage; create schema extensions;
    create extension pgcrypto with schema extensions;
    grant usage on schema auth, storage to anon, authenticated, service_role;
    create table auth.users(id uuid primary key, instance_id uuid, aud text, role text, email text,
      email_confirmed_at timestamptz, raw_app_meta_data jsonb,raw_user_meta_data jsonb,created_at timestamptz,updated_at timestamptz);
    create function auth.uid() returns uuid language sql stable as
      $$ select (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets(id),name text,unique(bucket_id,name));
    alter table storage.objects enable row level security;
    grant select,insert,update,delete on storage.objects to anon,authenticated;
    alter default privileges in schema public grant usage,select on sequences to authenticated,service_role;
  `);
  if (original) for (const name of ['20261214080000_core_schema.sql','20261214081000_rules_security.sql','20261214082000_rpcs_storage.sql','20261215090000_user_preferences.sql']) {
    await db.exec(await sqlFile('supabase/migrations/'+name));
  }
  return db;
}
