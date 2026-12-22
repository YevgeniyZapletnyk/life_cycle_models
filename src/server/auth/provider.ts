import { cookies } from 'next/headers';
import { authProviderName } from '@/lib/auth-config';
import { createClient } from '@/lib/supabase/server';
import { localAuth, SESSION_COOKIE } from './local-service';
export interface AuthProvider {
  getUser(): Promise<{ id: string } | null>;
}
export class LocalAuthProvider implements AuthProvider {
  async getUser() {
    return localAuth.getUser((await cookies()).get(SESSION_COOKIE)?.value);
  }
}
export class SupabaseAuthProvider implements AuthProvider {
  async getUser() {
    const { data, error } = await (await createClient()).auth.getUser();
    return error ? null : data.user ? { id: data.user.id } : null;
  }
}
export function authProvider(): AuthProvider {
  return authProviderName() === 'local' ? new LocalAuthProvider() : new SupabaseAuthProvider();
}
