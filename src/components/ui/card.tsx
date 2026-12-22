import { cn } from '@/lib/utils';
export function Card({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-border bg-card p-5 shadow-[0_2px_8px_#00000002] md:p-6',
        className,
      )}
      {...props}
    />
  );
}
