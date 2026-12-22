'use client';
import Link from 'next/link';
import { ArrowRight, Sparkles, Leaf, ArrowUpRight, Check } from 'lucide-react';
import { useDate, useDay, useProfile, useStatistics } from '@/hooks/use-data';
import { Heading, DatePicker, Loading, ErrorState, Empty } from '@/components/common';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MacroCards } from '@/components/macros';
import { AddFoodDialog } from '@/components/food-dialogs';
import { DiaryMeals } from '@/components/diary-meals';
import { CaloriesChart } from '@/components/charts';
import { goals } from '@/lib/constants';
export default function Dashboard() {
  const [date, setDate] = useDate(),
    day = useDay(date),
    profile = useProfile(),
    stats = useStatistics(date);
  return (
    <>
      <Heading
        eyebrow="Харчуйтесь усвідомлено"
        title={
          profile.data?.profile
            ? `Вітаємо, ${profile.data.profile.name.split(' ')[0]} 👋`
            : 'Ваш баланс починається тут'
        }
        description="Трохи турботи про себе — щодня. Ось як виглядає ваш раціон."
      >
        <DatePicker value={date} onChange={setDate} />
      </Heading>
      {day.isLoading ? (
        <Loading />
      ) : day.error ? (
        <ErrorState error={day.error} retry={() => day.refetch()} />
      ) : (
        day.data && (
          <>
            <div className="relative mb-6 flex overflow-hidden rounded-2xl border border-primary/10 bg-[#eaf0e3] p-6 dark:bg-primary/10 md:p-7">
              <div className="relative z-10 max-w-lg">
                <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/65 px-2.5 py-1 text-[10px] font-medium text-primary dark:bg-card">
                  <Leaf size={11} />
                  ВАШ ШЛЯХ ДО БАЛАНСУ
                </span>
                <h2 className="text-xl font-semibold tracking-tight md:text-2xl">
                  Харчуйтеся краще. Почувайтеся краще.
                </h2>
                <p className="mb-5 mt-2 max-w-sm text-xs leading-relaxed text-muted-foreground">
                  Ваш план адаптується до ваших цілей. Додайте прийом їжі — і ми допоможемо з
                  наступним кроком.
                </p>
                <AddFoodDialog date={date} />
              </div>
              <div className="pointer-events-none absolute -right-4 -top-8 hidden h-72 w-72 items-center justify-center sm:flex">
                <div className="absolute h-60 w-60 rounded-full border border-primary/15" />
                <div className="absolute h-44 w-44 rounded-full border border-primary/20" />
                <div className="flex h-32 w-32 rotate-[-18deg] items-center justify-center rounded-full bg-white/70 shadow-lg shadow-primary/5 dark:bg-card">
                  <Leaf className="text-primary" size={70} strokeWidth={1} />
                </div>
                <span className="absolute right-8 top-14 rounded-xl bg-card p-3 text-primary shadow-sm">
                  <Check size={20} />
                </span>
              </div>
            </div>
            <MacroCards totals={day.data.totals} targets={day.data.targets} />
            <div className="grid items-start gap-6 xl:grid-cols-[1.35fr_1fr]">
              <div className="space-y-6">
                <Card>
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-semibold">Харчування в динаміці</h2>
                      <p className="mt-1 text-xs text-muted-foreground">Останні 7 днів · ккал</p>
                    </div>
                    <Link
                      href="/statistics"
                      className="flex items-center gap-1 text-xs text-primary"
                    >
                      Статистика <ArrowUpRight size={14} />
                    </Link>
                  </div>
                  {stats.isLoading ? (
                    <Loading />
                  ) : stats.error ? (
                    <p className="py-12 text-center text-sm text-muted-foreground">
                      Не вдалося завантажити графік.
                    </p>
                  ) : stats.data?.loggedDays ? (
                    <CaloriesChart data={stats.data} />
                  ) : (
                    <Empty
                      title="Тут зростатиме ваша історія"
                      description="Додайте перший прийом їжі, щоб побачити графік харчування."
                    />
                  )}
                  <div className="mt-3 flex flex-wrap gap-5 border-t pt-4 text-[10px] text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-primary" />
                      Спожиті калорії
                    </span>
                    <span>┄ Поточний добовий орієнтир</span>
                  </div>
                </Card>
                <Card className="flex items-start gap-4 bg-primary/5">
                  <span className="rounded-xl bg-primary/10 p-3 text-primary">
                    <Sparkles size={21} />
                  </span>
                  <div className="flex-1">
                    <h2 className="text-sm font-semibold">
                      Наступний прийом — без зайвих роздумів
                    </h2>
                    <p className="mb-3 mt-2 text-xs leading-relaxed text-muted-foreground">
                      Доберемо продукти під ваш залишок калорій та баланс БЖУ.
                    </p>
                    <Link
                      href={`/recommendations?date=${date}`}
                      className="inline-flex items-center gap-2 text-xs font-semibold text-primary"
                    >
                      Переглянути рекомендації <ArrowRight size={14} />
                    </Link>
                  </div>
                </Card>
              </div>
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold">Ваші прийоми їжі</h2>
                    <p className="mt-1 text-xs text-muted-foreground">Кожен прийом має значення</p>
                  </div>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`/diary?date=${date}`}>
                      Усі записи <ArrowRight size={14} />
                    </Link>
                  </Button>
                </div>
                <DiaryMeals entries={day.data.entries} date={date} compact />
                <div className="mt-5 flex items-center justify-between rounded-xl border border-dashed p-4 text-xs">
                  <span className="text-muted-foreground">Ваша ціль</span>
                  <Link
                    href="/profile"
                    className="flex items-center gap-2 font-medium text-primary"
                  >
                    {profile.data?.profile && goals[profile.data.profile.goal]}
                    <ArrowUpRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          </>
        )
      )}
    </>
  );
}
