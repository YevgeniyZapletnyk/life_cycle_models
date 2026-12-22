import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { authenticationConfigured } from '@/lib/auth-config';
import { authProvider } from './auth/provider';
import { HttpError } from './errors';
export { HttpError } from './errors';
function allowedOrigin(request: Request) {
  const raw = request.headers.get('origin');
  if (!raw) return false;
  try {
    const origin = new URL(raw),
      allowed = new URL(process.env.NEXT_PUBLIC_APP_URL || request.url);
    if (origin.origin === allowed.origin) return true;
    const loopback = ['localhost', '127.0.0.1'];
    return (
      loopback.includes(allowed.hostname) &&
      loopback.includes(origin.hostname) &&
      allowed.port === origin.port &&
      allowed.protocol === origin.protocol
    );
  } catch {
    return false;
  }
}
export async function handle(request: Request, action: (userId: string) => Promise<unknown>) {
  return respond(request, async () => {
    if (!authenticationConfigured())
      throw new HttpError(503, 'Авторизацію не налаштовано. Перевірте .env.');
    const user = await authProvider().getUser();
    if (!user) throw new HttpError(401, 'Увійдіть, щоб продовжити.');
    return action(user.id);
  });
}
export async function respond(request: Request, action: () => Promise<unknown>) {
  try {
    if (!process.env.DATABASE_URL)
      throw new HttpError(503, 'Базу даних не налаштовано. Запустіть npm run local.');
    if (!['GET', 'HEAD'].includes(request.method)) {
      if (!allowedOrigin(request)) throw new HttpError(403, 'Джерело запиту не дозволене.');
    }
    return NextResponse.json(await action(), {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) {
    let status = 500,
      message = 'Не вдалося виконати запит. Спробуйте ще раз.';
    if (error instanceof HttpError) {
      status = error.status;
      message = error.message;
    } else if (error instanceof ZodError) {
      status = 400;
      message = error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    } else if (error instanceof SyntaxError) {
      status = 400;
      message = 'Некоректний формат запиту.';
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
      status = 503;
      message = 'База даних недоступна. Перевірте підключення та міграції.';
    } else if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      status = 409;
      message = 'Цей запис уже існує.';
    }
    if (status === 500)
      console.error(
        'API failure:',
        error instanceof Prisma.PrismaClientKnownRequestError
          ? error.code
          : error instanceof Error
            ? error.name
            : 'Unknown',
      );
    return NextResponse.json(
      { error: message },
      { status, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }
}
export async function body(request: Request) {
  const text = await request.text();
  if (text.length > 16_384) throw new HttpError(413, 'Запит завеликий.');
  return JSON.parse(text);
}
