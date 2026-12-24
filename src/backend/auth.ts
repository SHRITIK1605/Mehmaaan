import type { SupabaseClient } from '@supabase/supabase-js';
export type WorkspaceRole = 'owner' | 'manager' | 'frontdesk' | 'viewer' | 'property_manager' | 'staff';
export type Membership = { workspace_id: string; role: WorkspaceRole };
export function authCallback(appUrl: string) {
  const url = new URL(appUrl);
  if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost','127.0.0.1'].includes(url.hostname))) || url.username || url.password || url.search || url.hash) throw new Error('Invalid application URL');
  url.pathname = url.pathname.replace(/\/$/, '') + '/auth/callback';
  return url.href;
}
function check(error: { message?: string } | null, action: string) {
  // Provider details can contain personal data. UI gets stable messages only.
  if (error) throw new Error(action);
}
export function createAuthService(client: SupabaseClient, appUrl: string) {
  const callback = authCallback(appUrl);
  return {
    async signInWithEmail(email: string) {
      const normalized = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) || normalized.length > 254) throw new Error('Enter a valid email address.');
      const { error } = await client.auth.signInWithOtp({ email: normalized, options: { emailRedirectTo: callback } });
      check(error, 'Unable to request a sign-in email. Please try again later.');
    },
    async signInWithGoogle() {
      const { error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callback } });
      check(error, 'Unable to start Google sign-in.');
    },
    async completeCallback(code: string) {
      if (!code || code.length > 2048) throw new Error('Invalid sign-in callback.');
      const { error } = await client.auth.exchangeCodeForSession(code);
      check(error, 'Sign-in could not be completed. Start sign-in again.');
    },
    async access() {
      // getUser verifies with Auth; a localStorage session flag is never authority.
      const { data, error } = await client.auth.getUser();
      check(error, 'Please sign in again.');
      if (!data.user) return null;
      const memberships = await client.from('workspace_members').select('workspace_id,role').eq('user_id', data.user.id);
      check(memberships.error, 'Unable to load workspace access.');
      const rows = (memberships.data ?? []) as Membership[];
      if (rows.some((row) => !['owner','manager','frontdesk','viewer','property_manager','staff'].includes(row.role))) throw new Error('Unsupported workspace role.');
      return { user: data.user, memberships: rows };
    },
    async requireWorkspace(workspaceId: string, roles: WorkspaceRole[] = ['owner','manager','frontdesk','viewer','property_manager','staff']) {
      const access = await this.access();
      const membership = access?.memberships.find((row) => row.workspace_id === workspaceId && roles.includes(row.role));
      if (!membership) throw new Error('You do not have access to this workspace.');
      return membership; // UI convenience only. Every operation remains RLS protected.
    },
    async onboard(input: { business_name: string; owner_name: string; property_name: string; city?: string; phone?: string }) {
      const { data, error } = await client.rpc('create_workspace', { p: input });
      check(error, 'Unable to create your workspace.');
      return data as string;
    },
    async signOut() {
      const { error } = await client.auth.signOut({ scope: 'local' });
      check(error, 'Unable to sign out. Please try again.');
    },
  };
}
