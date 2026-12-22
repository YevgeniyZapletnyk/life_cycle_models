import { AuthForm } from '@/components/auth-form';
import { authenticationConfigured, authProviderName } from '@/lib/auth-config';
export const dynamic = 'force-dynamic';
export default function Forgot() {
  return (
    <AuthForm mode="forgot" configured={authenticationConfigured()} provider={authProviderName()} />
  );
}
