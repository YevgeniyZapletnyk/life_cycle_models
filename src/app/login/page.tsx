import { AuthForm } from '@/components/auth-form';
import { authenticationConfigured, authProviderName } from '@/lib/auth-config';
export const dynamic = 'force-dynamic';
export default function Login() {
  return (
    <AuthForm mode="login" configured={authenticationConfigured()} provider={authProviderName()} />
  );
}
