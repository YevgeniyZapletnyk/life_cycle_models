'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useTheme } from 'next-themes';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  UserRound,
  Apple,
  BookOpen,
  Sparkles,
  ChartNoAxesCombined,
  Leaf,
  Moon,
  Sun,
  LogOut,
  Menu,
  ArrowUpRight,
  X,
} from 'lucide-react';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';
import type { ProfileData } from '@/lib/types';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
const navigation = [
  ['/dashboard', 'Огляд', LayoutDashboard],
  ['/profile', 'Мій профіль', UserRound],
  ['/foods', 'Продукти', Apple],
  ['/diary', 'Щоденник', BookOpen],
  ['/recommendations', 'Рекомендації', Sparkles],
  ['/statistics', 'Статистика', ChartNoAxesCombined],
] as const;
export function Shell({
  children,
  configured,
  provider = 'supabase',
}: {
  children: React.ReactNode;
  configured: boolean;
  provider?: 'local' | 'supabase';
}) {
  const pathname = usePathname(),
    router = useRouter(),
    client = useQueryClient(),
    { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const profile = useQuery({
    queryKey: ['profile'],
    queryFn: () => api<ProfileData>('/api/profile'),
    enabled: configured,
  });
  const name = profile.data?.profile?.name || 'Ваш простір';
  async function logout() {
    try {
      if (provider === 'local') await api('/api/auth/logout', { method: 'POST', body: '{}' });
      else {
        const { error } = await createClient().auth.signOut();
        if (error) throw error;
      }
    } catch {
      toast.error('Не вдалося вийти. Спробуйте ще раз.');
      return;
    }
    client.clear();
    router.replace('/login');
    router.refresh();
  }
  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only z-50 bg-card p-3 focus:not-sr-only focus:fixed">
        До основного вмісту
      </a>
      {open && (
        <button
          aria-label="Закрити меню"
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r bg-card px-5 py-8 transition-transform lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <Link
          href="/dashboard"
          className="mb-11 flex items-center gap-2.5 px-3 text-2xl font-semibold tracking-tight"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Leaf size={23} />
          </span>
          nutri<span className="-ml-2 text-primary">plan</span>
          <span className="ml-auto lg:hidden" onClick={() => setOpen(false)}>
            <X size={18} />
          </span>
        </Link>
        <div className="mb-3 px-4 text-[10px] font-semibold uppercase tracking-[.18em] text-muted-foreground">
          Ваше харчування
        </div>
        <nav className="space-y-1.5">
          {navigation.map(([href, label, Icon]) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={cn(
                'flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition-colors',
                pathname === href
                  ? 'bg-primary/10 font-semibold text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <Icon size={19} strokeWidth={1.7} />
              {label}
              {pathname === href && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />
              )}
            </Link>
          ))}
        </nav>
        <div className="mt-auto pt-10">
          <div className="rounded-2xl bg-primary/7 p-4">
            <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Sparkles size={17} />
            </div>
            <p className="text-sm font-semibold">
              Маленькі кроки.
              <br />
              Великий баланс.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Піклуйтеся про себе, один прийом їжі за раз.
            </p>
            <Link
              href="/recommendations"
              onClick={() => setOpen(false)}
              className="mt-3 flex items-center gap-1 text-xs font-semibold text-primary"
            >
              До рекомендацій <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="mt-5 flex items-center gap-3 border-t px-2 pt-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e9e3d7] font-semibold text-[#786a51]">
              {name[0]?.toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{name}</p>
              <p className="text-[11px] text-muted-foreground">Особистий кабінет</p>
            </div>
            {configured && (
              <Button variant="ghost" size="icon" aria-label="Вийти" onClick={logout}>
                <LogOut size={17} />
              </Button>
            )}
          </div>
        </div>
      </aside>
      <div className="lg:pl-64">
        <header className="flex h-20 items-center justify-between border-b bg-card/75 px-5 md:px-9">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Відкрити меню"
              onClick={() => setOpen(true)}
            >
              <Menu size={21} />
            </Button>
            <span className="text-sm text-muted-foreground">
              Мій простір <span className="mx-3 text-border">/</span>
              <span className="text-foreground">
                {navigation.find((n) => n[0] === pathname)?.[1]}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Ваш баланс починається тут
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Перемкнути тему"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            >
              <Sun size={19} className="hidden dark:block" />
              <Moon size={19} className="dark:hidden" />
            </Button>
          </div>
        </header>
        <main id="main" className="page-enter mx-auto max-w-[1500px] p-5 md:p-9">
          {children}
        </main>
        <footer className="px-5 pb-6 text-center text-[11px] text-muted-foreground">
          NutriPlan · Усвідомлене харчування, щодня.
        </footer>
      </div>
    </div>
  );
}
