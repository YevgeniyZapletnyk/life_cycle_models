import { cookies } from 'next/headers';
import { respond, body, HttpError } from '@/server/http';
import { authProviderName } from '@/lib/auth-config';
import {
  credentialsSchema,
  recoverySchema,
  localAuth,
  SESSION_COOKIE,
  sessionCookieOptions,
} from '@/server/auth/local-service';
export const runtime = 'nodejs';
export async function POST(request: Request, context: { params: Promise<{ action: string }> }) {
  return respond(request, async () => {
    if (authProviderName() !== 'local') throw new HttpError(404, 'Локальна авторизація вимкнена.');
    const { action } = await context.params,
      store = await cookies();
    if (action === 'logout') {
      await localAuth.logout(store.get(SESSION_COOKIE)?.value);
      store.set(SESSION_COOKIE, '', { ...sessionCookieOptions(), maxAge: 0 });
      return { success: true };
    }
    if (action === 'register' || action === 'login') {
      const input = credentialsSchema.parse(await body(request));
      const result =
        action === 'register' ? await localAuth.register(input) : await localAuth.login(input);
      await localAuth.logout(store.get(SESSION_COOKIE)?.value);
      store.set(SESSION_COOKIE, result.token, sessionCookieOptions());
      return {
        success: true,
        ...('recoveryCode' in result ? { recoveryCode: result.recoveryCode } : {}),
      };
    }
    if (action === 'recover') {
      const result = await localAuth.recover(recoverySchema.parse(await body(request)));
      store.set(SESSION_COOKIE, '', { ...sessionCookieOptions(), maxAge: 0 });
      return result;
    }
    throw new HttpError(404, 'Операцію не знайдено.');
  });
}
