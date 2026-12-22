'use client';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  LoaderCircle,
  Sprout,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { ApiError } from '@/lib/api';
import { shiftDate } from '@/lib/utils';
export function Heading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.2em] text-primary">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl font-semibold tracking-tight md:text-[30px]">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}
export function Loading() {
  return (
    <div
      role="status"
      className="flex min-h-64 items-center justify-center gap-3 text-sm text-muted-foreground"
    >
      <LoaderCircle size={20} className="animate-spin" />
      Завантажуємо ваші дані…
    </div>
  );
}
export function ErrorState({ error, retry }: { error: Error; retry?: () => void }) {
  const status = error instanceof ApiError ? error.status : 0;
  return (
    <Card className="mx-auto my-10 max-w-xl text-center">
      <AlertCircle className="mx-auto mb-4 text-primary" size={32} />
      <h2 className="text-xl font-semibold">
        {status === 503
          ? 'Підключімо ваш простір'
          : status === 409
            ? 'Почнімо зі знайомства'
            : status === 401
              ? 'Увійдіть у свій кабінет'
              : 'Дані поки недоступні'}
      </h2>
      <p className="my-4 text-sm leading-relaxed text-muted-foreground">{error.message}</p>
      {status === 503 && (
        <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
          Для локальної роботи запустіть START.cmd або npm run local і залиште термінал відкритим.
          Інструкція в README.md допоможе перевірити підключення. Ваші збережені записи залишаються в базі.
        </p>
      )}
      {status === 409 ? (
        <Button asChild>
          <Link href="/profile">
            Заповнити профіль <ArrowRight size={16} />
          </Link>
        </Button>
      ) : status === 401 ? (
        <Button asChild>
          <Link href="/login">Увійти</Link>
        </Button>
      ) : (
        retry && (
          <Button variant="outline" onClick={retry}>
            Перевірити ще раз
          </Button>
        )
      )}
    </Card>
  );
}
export function Empty({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-9 text-center">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/8 text-primary">
        <Sprout size={24} strokeWidth={1.5} />
      </span>
      <h3 className="font-medium">{title}</h3>
      <p className="mb-5 mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {children}
    </div>
  );
}
export function DatePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (date: string) => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-xl border bg-card p-1">
      <Button
        size="icon"
        variant="ghost"
        aria-label="Попередній день"
        onClick={() => onChange(shiftDate(value, -1))}
      >
        <ChevronLeft size={17} />
      </Button>
      <Input
        aria-label="Дата раціону"
        type="date"
        min="2000-01-01"
        max="2100-12-31"
        value={value}
        onChange={(e) => {
          if (e.target.value) onChange(e.target.value);
        }}
        className="h-9 w-38 border-0 bg-transparent p-1 text-xs"
      />
      <Button
        size="icon"
        variant="ghost"
        aria-label="Наступний день"
        onClick={() => onChange(shiftDate(value, 1))}
      >
        <ChevronRight size={17} />
      </Button>
    </div>
  );
}
