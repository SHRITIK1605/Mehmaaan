const SECRET_WORDS = /SECRET|SERVER_KEY|SERVICE_ROLE|ACCESS_KEY|DATABASE_URL|RESEND_API_KEY|ENCRYPTION_KEY|JOB_TOKEN|OAUTH_CLIENT_SECRET/;
export function assertNoPublicSecrets(env) {
  for (const name of Object.keys(env)) {
    if (name.startsWith('VITE_') && SECRET_WORDS.test(name)) throw new Error(`Privileged setting must not use VITE_: ${name}`);
  }
}
function required(env, name) {
  const value = env[name]?.trim();
  if (!value) throw new Error(`Missing server setting: ${name}`);
  return value;
}
export function emailConfig(env = process.env) {
  assertNoPublicSecrets(env);
  if (env.EMAIL_DELIVERY_ENABLED !== 'true') throw new Error('Email delivery is disabled');
  const appEnv = required(env, 'APP_ENV');
  if (!['development', 'preview', 'production', 'test'].includes(appEnv)) throw new Error('Invalid APP_ENV');
  const url = new URL(required(env, 'SUPABASE_URL'));
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error('SUPABASE_URL must be an HTTPS origin');
  const token = required(env, 'EMAIL_JOB_TOKEN');
  if (token.length < 32) throw new Error('EMAIL_JOB_TOKEN must contain at least 32 characters');
  return { url: url.origin, key: required(env, 'SUPABASE_SERVER_KEY'), resendKey: required(env, 'RESEND_API_KEY'), token, appEnv };
}
