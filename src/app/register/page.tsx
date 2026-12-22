import { AuthForm } from '@/components/auth-form';
import { authenticationConfigured, authProviderName } from '@/lib/auth-config';
export const dynamic = 'force-dynamic';
export default function Register() {
  return (
    <AuthForm
      mode="register"
      configured={authenticationConfigured()}
      provider={authProviderName()}
    />
  );
}
