'use client';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Sparkles, ArrowRight, Utensils, Check } from 'lucide-react';
import { useDate } from '@/hooks/use-data';
import { Heading, DatePicker, Loading, ErrorState, Empty } from '@/components/common';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AddFoodDialog } from '@/components/food-dialogs';
import { MacroCards } from '@/components/macros';
import { api } from '@/lib/api';
import type { RecommendationsData } from '@/lib/types';
import { macroLabels } from '@/lib/constants';
import { dateSchema } from '@/lib/validation';
export default function RecommendationsPage() {
  const params = useSearchParams(),
    [current] = useDate(),
    [selected, setSelected] = useState<string | null>(null),
    [all, setAll] = useState(false);
  const parsed = dateSchema.safeParse(params.get('date')),
    date = selected ?? (parsed.success ? parsed.data : current);
  const query = useQuery({
    queryKey: ['recommendations', date],
    queryFn: () => api<RecommendationsData>(`/api/recommendations?date=${date}`),
  });
  return (
    <>
      <Heading
        eyebrow="Підібрано під ваш ритм"
        title="Що додати до раціону?"
        description="Персональні пропозиції з урахуванням вашої цілі та залишку КБЖУ."
      >
        <DatePicker value={date} onChange={setSelected} />
      </Heading>
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorState error={query.error} retry={() => query.refetch()} />
      ) : (
        query.data && (
          <>
            <MacroCards totals={query.data.totals} targets={query.data.targets} />
            <Card className="mb-6 flex gap-4 bg-primary/5">
              <Sparkles className="shrink-0 text-primary" size={24} />
              <div>
                <h2 className="text-sm font-semibold">Ваш раціон, ваш вибір</h2>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Алгоритм підбирає порцію до залишку калорій та оцінює відповідність залишку БЖУ.
                  Відсоток — відносна оцінка відповідності, а не медичний показник. Обрані в профілі
                  виключення враховано. Додавайте порції по черзі — наступні рекомендації
                  оновляться.
                </p>
              </div>
            </Card>
            {query.data.recommendations.length === 0 ? (
              <Card>
                <Empty
                  title={
                    query.data.remaining.calories < 50
                      ? 'Добовий орієнтир уже досягнуто'
                      : 'Немає відповідних продуктів'
                  }
                  description={
                    query.data.remaining.calories < 50
                      ? 'Пропозицій додаткових порцій на цей день немає. Ви все одно можете вести щоденник за своїми потребами.'
                      : 'Перевірте харчові виключення або додайте більше продуктів до каталогу.'
                  }
                />
              </Card>
            ) : (
              <>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-semibold">Найкраще підходять зараз</h2>
                  <span className="text-xs text-muted-foreground">За відповідністю ↓</span>
                </div>
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {query.data.recommendations.slice(0, all ? 12 : 6).map((r, i) => (
                    <Card key={r.food.id}>
                      <div className="mb-5 flex h-28 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-muted">
                        <Utensils size={42} strokeWidth={1.2} className="text-primary/65" />
                      </div>
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-[10px] text-muted-foreground">
                          {r.food.category} · {r.grams} г
                        </span>
                        <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-1 text-[10px] font-medium text-primary">
                          <Check size={10} />
                          {r.score}% відповідності
                        </span>
                      </div>
                      <h3 className="mb-2 font-semibold">{r.food.name}</h3>
                      <p className="mb-4 text-[11px] text-muted-foreground">
                        {i === 0 ? 'Перший вибір' : 'Альтернатива'} · враховано дефіцит:{' '}
                        {macroLabels[r.focus].toLowerCase()}
                      </p>
                      {r.explanation && (
                        <details className="mb-4 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
                          <summary className="cursor-pointer font-medium text-primary">
                            Чому ця рекомендація?
                          </summary>
                          <p className="mt-2 leading-relaxed">
                            Базова оцінка {r.explanation.base} + заповнення дефіциту БЖУ{' '}
                            {r.explanation.coveragePoints} + частка залишку калорій{' '}
                            {r.explanation.energyPoints} − перевищення залишку БЖУ{' '}
                            {r.explanation.excessPenalty}. Після обмеження до 0–100 і округлення:{' '}
                            {r.score}. Значення складових показано з точністю до 0,1.
                          </p>
                        </details>
                      )}
                      <div className="mb-5 flex flex-wrap gap-3 border-y py-3 text-xs">
                        <strong>{Math.round(r.macros.calories)} ккал</strong>
                        <span className="text-muted-foreground">
                          Б {r.macros.protein.toFixed(1)} · Ж {r.macros.fat.toFixed(1)} · В{' '}
                          {r.macros.carbs.toFixed(1)}
                        </span>
                      </div>
                      <AddFoodDialog
                        food={r.food}
                        initialGrams={r.grams}
                        initialMeal="LUNCH"
                        date={date}
                      >
                        <Button variant={i === 0 ? 'default' : 'outline'} className="w-full">
                          Обрати порцію <ArrowRight size={15} />
                        </Button>
                      </AddFoodDialog>
                    </Card>
                  ))}
                </div>
                {query.data.recommendations.length > 6 && (
                  <div className="mt-6 text-center">
                    <Button variant="outline" onClick={() => setAll(!all)}>
                      {all ? 'Менше пропозицій' : 'Показати більше альтернатив'}
                    </Button>
                  </div>
                )}
              </>
            )}
          </>
        )
      )}
    </>
  );
}
