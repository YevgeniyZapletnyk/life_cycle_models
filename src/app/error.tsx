'use client';
import { Button } from '@/components/ui/button';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-5 p-5">
      <h1 className="text-xl font-semibold">Не вдалося відкрити сторінку</h1>
      <p className="text-sm text-muted-foreground">Перевірте підключення та спробуйте ще раз.</p>
      <Button onClick={reset}>Спробувати знову</Button>
    </div>
  );
}
