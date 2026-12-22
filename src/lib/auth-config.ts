export type AuthProviderName = 'local' | 'supabase';
// Explicit local mode supports a self-contained installation; existing Supabase installations keep working.
export function authProviderName(): AuthProviderName {
  if (process.env.AUTH_PROVIDER === 'supabase') return 'supabase';
  if (process.env.AUTH_PROVIDER === 'local') return 'local';
  if (process.env.AUTH_PROVIDER) throw new Error('AUTH_PROVIDER має бути local або supabase.');
  return process.env.NEXT_PUBLIC_SUPABASE_URL ? 'supabase' : 'local';
}
export function authenticationConfigured() {
  return authProviderName() === 'local'
    ? Boolean(process.env.DATABASE_URL)
    : Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
