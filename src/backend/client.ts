import { createClient, type SupabaseClient } from '@supabase/supabase-js';
let instance: SupabaseClient | null = null;
/** Legacy public-only browser client; account sessions use the HttpOnly BFF. Public prerendering must never read an authenticated session. */
export function backendClient(): SupabaseClient {
  if (typeof window === 'undefined') throw new Error('Authenticated data is not available during public prerendering.');
  if (instance) return instance;
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Supabase client is not configured.');
  if (!key.startsWith('sb_publishable_')) throw new Error('Only a publishable key is allowed in the browser.');
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') throw new Error('Supabase requires HTTPS.');
  instance = createClient(parsed.origin, key, { auth: { flowType: 'pkce', persistSession: false, autoRefreshToken: true, detectSessionInUrl: false } });
  return instance;
}
