import Link from 'next/link';
import { Button } from '@/components/ui/button';
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 p-5">
      <span className="text-sm text-primary">404</span>
      <h1 className="text-2xl font-semibold">Цю сторінку не знайдено</h1>
      <Button asChild>
        <Link href="/dashboard">Повернутися до огляду</Link>
      </Button>
    </div>
  );
}
