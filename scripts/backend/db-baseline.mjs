import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
export function baselineTarget(env) {
  if (env.TEST_DATABASE_VERIFIED_NONPRODUCTION !== 'true') throw new Error('Verify and explicitly mark the target as non-production before running fixtures');
  const ref = env.TEST_DATABASE_PROJECT_REF;
  const production = env.PRODUCTION_SUPABASE_PROJECT_REF;
  if (!/^[a-z]{20}$/.test(ref ?? '') || !/^[a-z]{20}$/.test(production ?? '') || ref === production) throw new Error('Distinct verified test and production project refs are required');
  const url = new URL(env.TEST_DATABASE_URL ?? '');
  const hostMatch = url.hostname === `db.${ref}.supabase.co`;
  const poolMatch = url.hostname.endsWith('.pooler.supabase.com') && decodeURIComponent(url.username) === `postgres.${ref}`;
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || (!hostMatch && !poolMatch) || url.hostname.includes(production) || decodeURIComponent(url.username).includes(production)) throw new Error('Database connection does not match the approved test project');
  if (url.searchParams.has('sslmode') && url.searchParams.get('sslmode') !== 'verify-full') throw new Error('Database TLS verification must remain enabled');
  url.searchParams.set('sslmode', 'verify-full');
  return url.href;
}
export function parseBaseline(output, exitCode) {
  const marker = 'TEST RESULTS (rolled back)';
  if (exitCode !== 3 || !output.includes(marker)) throw new Error('Original suite did not reach its expected rollback report');
  const observations = output.slice(output.indexOf(marker)).split(/\r?\n/).filter((line) => /^T\d{2}\b/.test(line));
  const ids = observations.map((line) => line.slice(0,3));
  if (new Set(ids).size !== 61 || observations.length !== 61 || !Array.from({length:61},(_,i)=>`T${String(i+1).padStart(2,'0')}`).every((id)=>ids.includes(id))) throw new Error('Incomplete original database baseline');
  const failed = observations.filter((line) => {
    // Labels can say 'returns null'; only parse boolean result slots.
    const results = [...line.replace(/\([^)]*\)/g, '').matchAll(/(?::\s*|\b(?:code_ok|name_trim)=)(true|false|null)\b/gi)].map((match) => match[1].toLowerCase());
    return !results.length || results.some((value) => value !== 'true');
  });
  return { total: 61, failed, passed: 61 - failed.length };
}
export function main(env = process.env) {
  try {
    const target = baselineTarget(env);
    const result = spawnSync('psql', ['--no-psqlrc', '--set=ON_ERROR_STOP=1', '--set=VERBOSITY=terse', '--file', fileURLToPath(new URL('../../supabase/tests/db_tests.sql', import.meta.url))], {
      env: { ...env, PGDATABASE: target, PGSSLMODE: 'verify-full' }, encoding:'utf8', maxBuffer: 1024*1024,
    });
    if (result.error) throw new Error('psql could not be started');
    const report = parseBaseline(result.stdout + result.stderr, result.status);
    console.log(JSON.stringify(report));
    return report.failed.length ? 1 : 0;
  } catch (error) { console.error(error.message); return 2; }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main();
