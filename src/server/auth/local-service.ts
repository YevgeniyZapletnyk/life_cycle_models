import { z } from 'zod';
import { authRepository } from './repository';
import { hashPassword, verifyPassword, newToken, tokenHash } from './password';
import { HttpError } from '../errors';
export const credentialsSchema = z
  .object({
    email: z
      .email()
      .max(254)
      .transform((v) => v.toLowerCase()),
    password: z.string().min(8, 'Пароль: щонайменше 8 символів').max(128),
  })
  .strict();
export const recoverySchema = credentialsSchema.extend({
  recoveryCode: z.string().trim().min(32).max(100),
});
export const SESSION_COOKIE = 'nutriplan_session';
const SESSION_AGE = 7 * 24 * 60 * 60;
export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NEXT_PUBLIC_APP_URL?.startsWith('https://') ?? false,
    path: '/',
    maxAge: SESSION_AGE,
  };
}
async function limit(email: string) {
  const window = Math.floor(Date.now() / (15 * 60 * 1000)),
    expiresAt = new Date((window + 1) * 15 * 60 * 1000);
  await authRepository.cleanup();
  const global = await authRepository.attempt(`global:${window}`, expiresAt);
  if (global.attempts > 200)
    throw new HttpError(429, 'Забагато запитів входу. Спробуйте за 15 хвилин.');
  const attempts = await authRepository.attempt(`${tokenHash(email)}:${window}`, expiresAt);
  if (attempts.attempts > 10) throw new HttpError(429, 'Забагато спроб. Спробуйте за 15 хвилин.');
}
export class LocalAuthService {
  async register(input: z.infer<typeof credentialsSchema>) {
    await limit(input.email);
    if (await authRepository.findAccount(input.email))
      throw new HttpError(409, 'Цю адресу вже зареєстровано. Увійдіть або відновіть доступ.');
    const token = newToken(),
      recoveryCode = newToken(),
      expiresAt = new Date(Date.now() + SESSION_AGE * 1000);
    const account = await authRepository.createAccount(
      {
        email: input.email,
        passwordHash: await hashPassword(input.password),
        recoveryHash: tokenHash(recoveryCode),
      },
      { tokenHash: tokenHash(token), expiresAt },
    );
    return { userId: account.id, token, recoveryCode };
  }
  async login(input: z.infer<typeof credentialsSchema>) {
    await limit(input.email);
    const account = await authRepository.findAccount(input.email);
    if (!account) {
      await hashPassword(input.password);
      throw new HttpError(401, 'Неправильна пошта або пароль.');
    }
    if (!(await verifyPassword(input.password, account.passwordHash)))
      throw new HttpError(401, 'Неправильна пошта або пароль.');
    const token = newToken();
    await authRepository.createSession(
      account.id,
      tokenHash(token),
      new Date(Date.now() + SESSION_AGE * 1000),
    );
    return { userId: account.id, token };
  }
  async getUser(token?: string) {
    if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
    const session = await authRepository.findSession(tokenHash(token));
    return session && session.expiresAt > new Date() ? { id: session.accountId } : null;
  }
  async logout(token?: string) {
    if (token) await authRepository.deleteSession(tokenHash(token));
  }
  async recover(input: z.infer<typeof recoverySchema>) {
    await limit(input.email);
    const account = await authRepository.findAccount(input.email),
      oldRecoveryHash = tokenHash(input.recoveryCode);
    if (!account || account.recoveryHash !== oldRecoveryHash)
      throw new HttpError(400, 'Пошта або код відновлення неправильні.');
    const recoveryCode = newToken();
    const changed = await authRepository.recover(
      account.id,
      oldRecoveryHash,
      await hashPassword(input.password),
      tokenHash(recoveryCode),
    );
    if (!changed) throw new HttpError(400, 'Цей код уже використано.');
    return { recoveryCode };
  }
}
export const localAuth = new LocalAuthService();
