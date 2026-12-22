'use client';
import { useSearchParams } from 'next/navigation';
import { useDate, useDay } from '@/hooks/use-data';
import { Heading, DatePicker, Loading, ErrorState } from '@/components/common';
import { MacroCards } from '@/components/macros';
import { DiaryMeals } from '@/components/diary-meals';
import { AddFoodDialog } from '@/components/food-dialogs';
import { dateSchema } from '@/lib/validation';
import { useState } from 'react';
export default function DiaryPage() {
  const params = useSearchParams(),
    [current] = useDate(),
    [selected, setSelected] = useState<string | null>(null);
  const parsed = dateSchema.safeParse(params.get('date')),
    date = selected ?? (parsed.success ? parsed.data : current),
    day = useDay(date);
  return (
    <>
      <Heading
        eyebrow="Усе починається з уваги"
        title="Щоденник харчування"
        description="Ваші прийоми їжі, порції та щоденний баланс в одному місці."
      >
        <div className="flex flex-wrap gap-3">
          <DatePicker value={date} onChange={setSelected} />
          <AddFoodDialog date={date} />
        </div>
      </Heading>
      {day.isLoading ? (
        <Loading />
      ) : day.error ? (
        <ErrorState error={day.error} retry={() => day.refetch()} />
      ) : (
        day.data && (
          <>
            <MacroCards totals={day.data.totals} targets={day.data.targets} />
            <DiaryMeals date={date} entries={day.data.entries} />
            <p className="mt-5 text-xs text-muted-foreground">
              Виберіть іншу дату, щоб переглянути історію або спланувати майбутній день.
            </p>
          </>
        )
      )}
    </>
  );
}
