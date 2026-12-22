import { AuthForm } from '@/components/auth-form';
import { authenticationConfigured, authProviderName } from '@/lib/auth-config';
export const dynamic = 'force-dynamic';
export default function Reset() {
  return (
    <AuthForm mode="reset" configured={authenticationConfigured()} provider={authProviderName()} />
  );
}
