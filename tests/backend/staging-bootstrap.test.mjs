import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDatabase} from './helpers/database.mjs';
import {bootstrapSql,originals} from '../../scripts/backend/staging-bootstrap.mjs';
test('reviewable staging bootstrap records original migration sources atomically and refuses a used target',async()=>{
 const db=await createDatabase({original:false});try{
 const sql=await bootstrapSql({projectRef:'yodcmtplejfokvtcpcfw',productionRef:'rynygvjgbjmirakbbycl'});
 await db.exec(sql);
 assert.deepEqual((await db.query('select version from supabase_migrations.schema_migrations order by version')).rows.map(x=>x.version),originals.map(x=>x.slice(0,14)));
 await assert.rejects(db.exec(sql),/Expected empty staging database/);
 await db.exec('rollback');
 assert.equal((await db.query('select count(*)::int n from supabase_migrations.schema_migrations')).rows[0].n,4);
 await assert.rejects(bootstrapSql({projectRef:'rynygvjgbjmirakbbycl',productionRef:'rynygvjgbjmirakbbycl'}),/Distinct/);
 }finally{await db.close();}
});
