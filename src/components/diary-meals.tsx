'use client';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Coffee, Sun, Moon, Apple, Plus, Trash2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogTrigger } from './ui/dialog';
import { Field, Input, Select } from './ui/input';
import { AddFoodDialog } from './food-dialogs';
import { meals } from '@/lib/constants';
import { portion, sumEntries } from '@/domain/nutrition';
import type { Entry } from '@/lib/types';
import { api } from '@/lib/api';
import { entryUpdateSchema } from '@/lib/validation';
const icons = { BREAKFAST: Coffee, LUNCH: Sun, DINNER: Moon, SNACK: Apple };
function EditEntry({ entry }: { entry: Entry }) {
  const [open, setOpen] = useState(false),
    client = useQueryClient();
  const mutation = useMutation({
    mutationFn: (data: unknown) =>
      api(`/api/diary/${entry.id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    onSuccess: async () => {
      await Promise.all(
        ['diary', 'statistics', 'recommendations'].map((k) =>
          client.invalidateQueries({ queryKey: [k] }),
        ),
      );
      setOpen(false);
      toast.success('Порцію оновлено');
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="icon" variant="ghost" aria-label={`Редагувати ${entry.name}`}>
          <Pencil size={14} />
        </Button>
      </DialogTrigger>
      <DialogContent title="Редагувати порцію" description={entry.name}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              parsed = entryUpdateSchema.safeParse({
                grams: Number(f.get('grams')),
                meal: f.get('meal'),
              });
            if (!parsed.success) {
              toast.error(parsed.error.issues[0].message);
              return;
            }
            mutation.mutate(parsed.data);
          }}
        >
          <Field label="Порція, г">
            <Input
              name="grams"
              type="number"
              min="1"
              max="3000"
              step="0.1"
              required
              defaultValue={entry.grams}
            />
          </Field>
          <Field label="Прийом їжі">
            <Select name="meal" defaultValue={entry.meal}>
              {Object.entries(meals).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Button className="w-full" disabled={mutation.isPending}>
            Зберегти
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export function DiaryMeals({
  entries,
  date,
  compact = false,
}: {
  entries: Entry[];
  date: string;
  compact?: boolean;
}) {
  const client = useQueryClient();
  const deletion = useMutation({
    mutationFn: (id: string) => api(`/api/diary/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await Promise.all(
        ['diary', 'statistics', 'recommendations'].map((k) =>
          client.invalidateQueries({ queryKey: [k] }),
        ),
      );
      toast.success('Запис видалено');
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <div className={compact ? 'space-y-3' : 'grid gap-5 xl:grid-cols-2'}>
      {Object.entries(meals).map(([key, label]) => {
        const meal = key as Entry['meal'],
          items = entries.filter((e) => e.meal === meal),
          totals = sumEntries(items),
          Icon = icons[meal];
        return (
          <Card key={key} className={compact ? 'p-4 md:p-4' : ''}>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-primary">
                <Icon size={19} strokeWidth={1.6} />
              </span>
              <div className="flex-1">
                <h3 className="text-sm font-semibold">{label}</h3>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {items.length
                    ? `${items.length} продуктів · ${Math.round(totals.calories)} ккал`
                    : 'Ще немає записів'}
                </p>
              </div>
              <AddFoodDialog date={date} initialMeal={meal}>
                <Button size="icon" variant="ghost" aria-label={`Додати до ${label.toLowerCase()}`}>
                  <Plus size={18} />
                </Button>
              </AddFoodDialog>
            </div>
            {items.length > 0 && (
              <div className="mt-4 divide-y">
                {items.map((entry) => (
                  <div key={entry.id} className="flex items-center gap-2 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">{entry.name}</p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {entry.grams} г · {Math.round(portion(entry, entry.grams).calories)} ккал
                        {!compact &&
                          ` · Б ${portion(entry, entry.grams).protein.toFixed(1)} · Ж ${portion(entry, entry.grams).fat.toFixed(1)} · В ${portion(entry, entry.grams).carbs.toFixed(1)}`}
                      </p>
                    </div>
                    <EditEntry entry={entry} />
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Видалити ${entry.name}`}
                      disabled={deletion.isPending}
                      onClick={() => deletion.mutate(entry.id)}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            {!compact && items.length === 0 && (
              <p className="py-7 text-center text-xs text-muted-foreground">
                Додайте продукт, щоб почати цей прийом їжі.
              </p>
            )}
          </Card>
        );
      })}
    </div>
  );
}
