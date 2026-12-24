// A reviewable SQL-editor fallback, not an automatic deployment or a replacement
// for Supabase migration tooling. Sources are never modified. No network access.
import {readFile} from 'node:fs/promises';
export const originals=['20261214080000_core_schema.sql','20261214081000_rules_security.sql','20261214082000_rpcs_storage.sql','20261215090000_user_preferences.sql'];
export async function bootstrapSql({projectRef,productionRef}){
 if(!/^[a-z]{20}$/.test(projectRef??'')||!/^[a-z]{20}$/.test(productionRef??'')||projectRef===productionRef)throw new Error('Distinct staging and production refs required');
 let sql=`-- STAGING ONLY: ${projectRef}. Verify SQL-editor project before Run.\n-- Never execute on production ${productionRef}.\nbegin;\ndo $guard$ begin if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','p')) or exists(select 1 from auth.users) or exists(select 1 from storage.objects) or to_regclass('supabase_migrations.schema_migrations') is not null then raise exception 'Expected empty staging database; stop and reconcile';end if;end $guard$;\ncreate schema supabase_migrations;\nrevoke all on schema supabase_migrations from public,anon,authenticated;\ncreate table supabase_migrations.schema_migrations(version varchar primary key,statements text[],name varchar);\nalter table supabase_migrations.schema_migrations enable row level security;\nrevoke all on supabase_migrations.schema_migrations from public,anon,authenticated;\n`;
 for(const name of originals){
  const source=await readFile(new URL('../../supabase/migrations/'+name,import.meta.url),'utf8');
  if(source.includes('$migration_source$'))throw new Error('Unexpected delimiter');
  sql+=`\ndo $apply$ declare source_sql text:=$migration_source$${source}$migration_source$;begin execute source_sql;insert into supabase_migrations.schema_migrations(version,statements,name) values('${name.slice(0,14)}',array[source_sql],'${name.slice(15,-4)}');end $apply$;\n`;
 }
 return sql+'commit;\nselect version,name from supabase_migrations.schema_migrations order by version;\n';
}
