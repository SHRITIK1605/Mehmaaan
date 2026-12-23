-- Read-only inventory. Run as the approved database administrator; no guest data
-- or secret values are selected. Capture before any migration/baseline execution.
begin read only;
select current_database() as database_name, current_user as database_role, version();
select schema_name from information_schema.schemata
 where schema_name in ('public','private','auth','storage','supabase_migrations');
select to_regclass('supabase_migrations.schema_migrations') as migration_history_table;
-- If present, separately inspect version/name from schema_migrations and compare
-- with the repo's timestamped files. Do not mark migrations applied or repaired.
select table_schema, table_name, column_name, data_type, is_nullable
 from information_schema.columns
 where table_schema in ('public','private') order by table_schema,table_name,ordinal_position;
select n.nspname as schema_name, t.relname as table_name, c.conname, pg_get_constraintdef(c.oid) as definition
 from pg_constraint c join pg_class t on t.oid=c.conrelid join pg_namespace n on n.oid=t.relnamespace
 where n.nspname in ('public','private') order by 1,2,3;
select schemaname,tablename,policyname,roles,cmd,qual,with_check
 from pg_policies where schemaname in ('public','private','storage') order by 1,2,3;
select n.nspname as schema_name,c.relname,c.relrowsecurity,c.relforcerowsecurity
 from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname in ('public','private') and c.relkind='r' order by 1,2;
select n.nspname as schema_name,p.proname,pg_get_function_identity_arguments(p.oid) as arguments,p.prosecdef
 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname in ('public','private') order by 1,2,3;
select table_schema,table_name,grantee,privilege_type from information_schema.role_table_grants
 where table_schema in ('public','private','storage') and grantee in ('anon','authenticated','service_role') order by 1,2,3,4;
rollback;
