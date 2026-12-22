'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { z } from 'zod';
import { Leaf, ArrowRight, CheckCircle2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from './ui/button';
import { Input, Field } from './ui/input';
import { Card } from './ui/card';
import { api } from '@/lib/api';
export function AuthForm({
  mode,
  configured,
  provider = 'supabase',
}: {
  mode: 'login' | 'register' | 'forgot' | 'reset';
  configured: boolean;
  provider?: 'local' | 'supabase';
}) {
  const router = useRouter(),
    [pending, setPending] = useState(false),
    [error, setError] = useState(''),
    [success, setSuccess] = useState(''),
    [recoveryCode, setRecoveryCode] = useState('');
  const localRecovery = provider === 'local' && (mode === 'forgot' || mode === 'reset');
  const titles = {
    login: 'Раді бачити вас знову',
    register: 'Ваш баланс починається тут',
    forgot: 'Відновлення доступу',
    reset: 'Новий пароль',
  };
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#eaf0e3] p-14 text-[#26352b] lg:flex">
        <Link href="/" className="flex items-center gap-2 text-2xl font-semibold">
          <Leaf className="text-[#658b4e]" />
          nutriplan
        </Link>
        <div className="relative z-10">
          <div className="mb-10 flex h-40 w-40 items-center justify-center rounded-full border border-[#658b4e]/20 bg-white/40">
            <Leaf size={90} strokeWidth={1} className="text-[#658b4e]" />
          </div>
          <p className="max-w-md text-5xl font-semibold leading-tight tracking-tight">
            Менше здогадок.
            <br />
            Більше балансу.
          </p>
          <p className="mt-6 max-w-sm text-sm leading-7 text-[#788270]">
            Зрозумійте свої потреби, знайдіть улюблені продукти та створіть харчові звички, які
            працюють для вас.
          </p>
        </div>
        <p className="text-xs text-[#788270]">Ваш особистий простір усвідомленого харчування.</p>
        <div className="absolute -right-50 top-40 h-[600px] w-[600px] rounded-full border border-[#658b4e]/10" />
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-10 flex items-center gap-2 text-xl font-semibold lg:hidden">
            <Leaf className="text-primary" />
            nutriplan
          </Link>
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[.2em] text-primary">
            Піклування про себе — щодня
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">{titles[mode]}</h1>
          <p className="mb-8 mt-3 text-sm text-muted-foreground">
            {mode === 'login'
              ? 'Увійдіть, щоб продовжити свій шлях.'
              : mode === 'register'
                ? 'Створіть обліковий запис для персонального плану.'
                : 'Безпечно поверніться до свого простору.'}
          </p>
          {!configured ? (
            <Card>
              <p className="text-sm leading-relaxed">
                Застосунок ще не налаштовано. Для локальної роботи запустіть START.cmd або npm run local.
                Якщо обрано Supabase, додайте його URL і публічний ключ у .env за інструкцією README.md.
              </p>
              <Button asChild variant="outline" className="mt-5">
                <Link href="/dashboard">
                  Відкрити застосунок <ArrowRight size={16} />
                </Link>
              </Button>
            </Card>
          ) : success ? (
            <div
              role="status"
              className="rounded-xl border border-primary/20 bg-primary/5 p-5 text-sm leading-relaxed"
            >
              <CheckCircle2 className="mb-3 text-primary" />
              {success}
              {recoveryCode && (
                <div className="mt-4">
                  <p className="mb-2 font-medium">
                    Збережіть код відновлення. Він показується лише зараз:
                  </p>
                  <code
                    data-testid="recovery-code"
                    className="block break-all rounded-lg bg-card p-3 select-all"
                  >
                    {recoveryCode}
                  </code>
                  <p className="mt-2 text-xs">
                    Без пароля та цього коду відновити локальний обліковий запис неможливо.
                  </p>
                </div>
              )}
              <Link
                href={provider === 'local' && mode === 'register' ? '/profile' : '/login'}
                className="mt-4 block font-medium text-primary"
              >
                {provider === 'local' && mode === 'register'
                  ? 'Код збережено — заповнити профіль'
                  : 'Перейти до входу'}
              </Link>
            </div>
          ) : (
            <form
              className="space-y-5"
              onSubmit={async (e) => {
                e.preventDefault();
                setPending(true);
                setError('');
                try {
                  const f = new FormData(e.currentTarget),
                    email = String(f.get('email') ?? ''),
                    password = String(f.get('password') ?? ''),
                    appUrl = window.location.origin;
                  if ((mode !== 'reset' || localRecovery) && !z.email().safeParse(email).success)
                    throw new Error('Вкажіть коректну електронну адресу.');
                  if ((mode !== 'forgot' || localRecovery) && password.length < 8)
                    throw new Error('Пароль має містити щонайменше 8 символів.');
                  if (provider === 'local') {
                    const result = await api<{ recoveryCode?: string }>(
                      `/api/auth/${localRecovery ? 'recover' : mode}`,
                      {
                        method: 'POST',
                        body: JSON.stringify({
                          email: email.trim(),
                          password,
                          ...(localRecovery
                            ? { recoveryCode: String(f.get('recoveryCode') || '') }
                            : {}),
                        }),
                      },
                    );
                    if (result.recoveryCode) {
                      setRecoveryCode(result.recoveryCode);
                      setSuccess(
                        mode === 'register'
                          ? 'Обліковий запис створено. Пошта використовується як логін — підтвердження листом не потрібне.'
                          : 'Пароль змінено, усі попередні сесії завершено. Старий код відновлення більше не діє.',
                      );
                    } else {
                      router.replace('/dashboard');
                      router.refresh();
                    }
                    return;
                  }
                  const supabase = createClient();
                  if (mode === 'login') {
                    const result = await supabase.auth.signInWithPassword({ email, password });
                    if (result.error)
                      throw new Error(
                        'Не вдалося увійти. Перевірте пошту, пароль і підтвердження адреси.',
                      );
                    router.replace('/dashboard');
                    router.refresh();
                  }
                  if (mode === 'register') {
                    const result = await supabase.auth.signUp({
                      email,
                      password,
                      options: { emailRedirectTo: `${appUrl}/auth/callback` },
                    });
                    if (result.error)
                      throw new Error(
                        'Не вдалося зареєструватися. Перевірте дані або спробуйте пізніше.',
                      );
                    if (result.data.session) {
                      router.replace('/profile');
                      router.refresh();
                    } else
                      setSuccess(
                        'Перевірте електронну пошту та перейдіть за посиланням підтвердження. Якщо лист не надійшов, перевірте спам або спробуйте увійти.',
                      );
                  }
                  if (mode === 'forgot') {
                    const result = await supabase.auth.resetPasswordForEmail(email, {
                      redirectTo: `${appUrl}/auth/callback?next=/reset-password`,
                    });
                    if (result.error)
                      throw new Error('Не вдалося надіслати запит. Спробуйте пізніше.');
                    setSuccess(
                      'Якщо ця адреса зареєстрована, ви отримаєте лист із посиланням для відновлення пароля.',
                    );
                  }
                  if (mode === 'reset') {
                    const result = await supabase.auth.updateUser({ password });
                    if (result.error)
                      throw new Error(
                        'Посилання недійсне або застаріло. Запросіть новий лист відновлення.',
                      );
                    await supabase.auth.signOut();
                    setSuccess('Пароль оновлено. Увійдіть із новим паролем.');
                  }
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Не вдалося виконати запит.');
                } finally {
                  setPending(false);
                }
              }}
            >
              {(mode !== 'reset' || localRecovery) && (
                <Field label="Електронна пошта">
                  <Input
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                  />
                </Field>
              )}
              {localRecovery && (
                <Field label="Код відновлення" hint="Код, який ви зберегли після реєстрації.">
                  <Input
                    name="recoveryCode"
                    required
                    minLength={32}
                    maxLength={100}
                    autoComplete="off"
                  />
                </Field>
              )}
              {(mode !== 'forgot' || localRecovery) && (
                <Field label="Пароль" hint={mode !== 'login' ? 'Щонайменше 8 символів' : undefined}>
                  <Input
                    name="password"
                    type="password"
                    minLength={8}
                    maxLength={128}
                    required
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    placeholder="••••••••"
                  />
                </Field>
              )}
              {mode === 'login' && (
                <div className="text-right">
                  <Link href="/forgot-password" className="text-xs text-primary">
                    Забули пароль?
                  </Link>
                </div>
              )}
              {error && (
                <p
                  role="alert"
                  className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive"
                >
                  {error}
                </p>
              )}
              <Button className="w-full" disabled={pending}>
                {pending
                  ? 'Зачекайте…'
                  : mode === 'login'
                    ? 'Увійти'
                    : mode === 'register'
                      ? 'Створити обліковий запис'
                      : mode === 'forgot'
                        ? localRecovery
                          ? 'Відновити доступ'
                          : 'Надіслати посилання'
                        : 'Зберегти пароль'}
                <ArrowRight size={16} />
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                {mode === 'login' ? (
                  <>
                    Ще немає облікового запису?{' '}
                    <Link href="/register" className="font-medium text-primary">
                      Зареєструватися
                    </Link>
                  </>
                ) : (
                  <Link href="/login" className="font-medium text-primary">
                    Повернутися до входу
                  </Link>
                )}
              </p>
            </form>
          )}
          <p className="mt-10 text-center text-[10px] leading-relaxed text-muted-foreground">
            Ваші записи доступні лише у вашому обліковому записі.
          </p>
        </div>
      </div>
    </div>
  );
}
