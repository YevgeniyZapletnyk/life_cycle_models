import { redirect } from 'next/navigation';
import { authenticationConfigured, authProviderName } from '@/lib/auth-config';
import { authProvider } from '@/server/auth/provider';
import { Shell } from '@/components/shell';
export const dynamic = 'force-dynamic';
export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const configured = authenticationConfigured() && Boolean(process.env.DATABASE_URL);
  if (configured) {
    const user = await authProvider().getUser();
    if (!user) redirect('/login');
  }
  return (
    <Shell configured={configured} provider={authProviderName()}>
      {children}
    </Shell>
  );
}
