'use client';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, CalendarDays, Flame, Scale, Download } from 'lucide-react';
import { statisticsCsv } from '@/domain/reports';
import { useDate, useStatistics } from '@/hooks/use-data';
import { Heading, Loading, ErrorState, Empty, DatePicker } from '@/components/common';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Select, Field } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { CaloriesChart, WeightChart } from '@/components/charts';
import { weightSchema } from '@/lib/validation';
import { api } from '@/lib/api';
import { dateLabel } from '@/lib/utils';
function WeightDialog({ date }: { date: string }) {
  const [open, setOpen] = useState(false),
    client = useQueryClient();
  const mutation = useMutation({
    mutationFn: (data: unknown) =>
      api('/api/weights', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: async () => {
      await Promise.all(
        ['profile', 'statistics', 'diary', 'recommendations'].map((k) =>
          client.invalidateQueries({ queryKey: [k] }),
        ),
      );
      setOpen(false);
      toast.success('Вагу записано');
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus size={16} />
          Записати вагу
        </Button>
      </DialogTrigger>
      <DialogContent title="Новий запис ваги" description="Динаміка важливіша за одне число.">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              parsed = weightSchema.safeParse({
                date: f.get('date'),
                weight: Number(f.get('weight')),
              });
            if (!parsed.success) {
              toast.error(parsed.error.issues[0].message);
              return;
            }
            mutation.mutate(parsed.data);
          }}
        >
          <Field label="Дата">
            <Input type="date" name="date" defaultValue={date} required />
          </Field>
          <Field label="Вага, кг">
            <Input type="number" name="weight" min="35" max="300" step="0.1" required />
          </Field>
          <Button className="w-full" disabled={mutation.isPending}>
            Зберегти
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export default function StatisticsPage() {
  const [date, setDate] = useDate(),
    [days, setDays] = useState(7),
    query = useStatistics(date, days);
  return (
    <>
      <Heading
        eyebrow="Бачити більше, ніж цифри"
        title="Ваш прогрес"
        description="Історія харчування та динаміка ваги у зручному огляді."
      >
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={!query.data}
            onClick={() => {
              if (!query.data) return;
              const url = URL.createObjectURL(
                new Blob([statisticsCsv(query.data)], { type: 'text/csv;charset=utf-8' }),
              );
              const link = document.createElement('a');
              link.href = url;
              link.download = `nutriplan-${date}.csv`;
              link.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            <Download size={16} />
            Експорт CSV
          </Button>
          <WeightDialog date={date} />
        </div>
      </Heading>
      <div className="mb-6 flex flex-wrap gap-3">
        <DatePicker value={date} onChange={setDate} />
        <Select
          className="w-auto"
          aria-label="Період статистики"
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
        >
          <option value={7}>Останні 7 днів</option>
          <option value={30}>Останні 30 днів</option>
          <option value={90}>Останні 90 днів</option>
        </Select>
      </div>
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorState error={query.error} retry={() => query.refetch()} />
      ) : (
        query.data && (
          <>
            <div className="mb-6 grid gap-4 sm:grid-cols-3">
              {[
                [CalendarDays, 'Днів із записами', `${query.data.loggedDays} / ${days}`],
                [Flame, 'Середнє за заповнені дні', `${query.data.averageCalories} ккал`],
                [
                  Scale,
                  'Остання вага за період',
                  query.data.weights.length
                    ? `${query.data.weights.at(-1)!.weight} кг`
                    : 'Немає записів',
                ],
              ].map(([Icon, label, value]) => {
                const I = Icon as typeof Scale;
                return (
                  <Card key={String(label)}>
                    <div className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
                      <I size={17} className="text-primary" />
                      {String(label)}
                    </div>
                    <strong className="text-2xl font-semibold">{String(value)}</strong>
                  </Card>
                );
              })}
            </div>
            <div className="mb-6 grid gap-6 xl:grid-cols-2">
              <Card>
                <h2 className="mb-2 font-semibold">Калорійність раціону</h2>
                <p className="mb-4 text-xs text-muted-foreground">
                  Пунктир — поточний орієнтир. Дні без записів — пропуски.
                </p>
                {query.data.loggedDays ? (
                  <CaloriesChart data={query.data} />
                ) : (
                  <Empty
                    title="Перший запис — перший крок"
                    description="Додавайте продукти до щоденника, щоб бачити свою динаміку."
                  />
                )}
              </Card>
              <Card>
                <h2 className="mb-2 font-semibold">Динаміка ваги</h2>
                <p className="mb-4 text-xs text-muted-foreground">
                  Ваші вимірювання за обраний період · кг
                </p>
                {query.data.weights.length ? (
                  <WeightChart data={query.data.weights} />
                ) : (
                  <Empty
                    title="Поки немає вимірювань"
                    description="Запишіть свою вагу, щоб почати відстеження."
                  />
                )}
              </Card>
            </div>
            <Card>
              <h2 className="mb-5 font-semibold">Історія за днями</h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[530px] text-left text-sm">
                  <caption className="sr-only">Калорії, БЖУ та вага за кожен день</caption>
                  <thead>
                    <tr className="border-b text-xs text-muted-foreground">
                      {['Дата', 'Калорії', 'Білки', 'Жири', 'Вуглеводи', 'Вага'].map((h) => (
                        <th key={h} scope="col" className="pb-3 font-medium">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...query.data.daily].reverse().map((d) => {
                      const weight = query.data!.weights.find(
                        (w) => w.date.slice(0, 10) === d.date,
                      );
                      return (
                        <tr key={d.date} className="border-b last:border-0">
                          <td className="py-3">{dateLabel(d.date)}</td>
                          <td>{d.hasEntries ? `${Math.round(d.calories)} ккал` : '—'}</td>
                          <td>{d.hasEntries ? `${d.protein.toFixed(1)} г` : '—'}</td>
                          <td>{d.hasEntries ? `${d.fat.toFixed(1)} г` : '—'}</td>
                          <td>{d.hasEntries ? `${d.carbs.toFixed(1)} г` : '—'}</td>
                          <td>{weight ? `${weight.weight} кг` : '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )
      )}
    </>
  );
}
