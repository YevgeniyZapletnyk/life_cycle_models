'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogTrigger } from './ui/dialog';
import { Button } from './ui/button';
import { Input, Select, Field } from './ui/input';
import { api } from '@/lib/api';
import type { Food, FoodPage } from '@/lib/types';
import { meals, categories, tags } from '@/lib/constants';
import { entrySchema, foodSchema, type EntryInput, type FoodInput } from '@/lib/validation';
import { portion } from '@/domain/nutrition';
import { Loading, ErrorState } from './common';
export function AddFoodDialog({
  date,
  initialMeal = 'BREAKFAST',
  food,
  initialGrams,
  children,
}: {
  date: string;
  initialMeal?: EntryInput['meal'];
  food?:
    | Food
    | {
        id: string;
        name: string;
        calories: number;
        protein: number;
        fat: number;
        carbs: number;
        serving: number;
      };
  initialGrams?: number;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false),
    [search, setSearch] = useState(''),
    [selected, setSelected] = useState(food),
    [grams, setGrams] = useState(initialGrams ?? food?.serving ?? 100),
    [meal, setMeal] = useState(initialMeal);
  const client = useQueryClient();
  const products = useQuery({
    queryKey: ['foods', 'picker', search],
    queryFn: () => api<FoodPage>(`/api/foods?search=${encodeURIComponent(search)}`),
    enabled: open && !food,
  });
  const mutation = useMutation({
    mutationFn: (input: EntryInput) =>
      api('/api/diary', { method: 'POST', body: JSON.stringify(input) }),
    onSuccess: async () => {
      await Promise.all(
        ['diary', 'statistics', 'recommendations'].map((key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      );
      toast.success('Продукт додано до щоденника');
      setOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const macros = selected ? portion(selected, grams || 0) : null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button>
            <Plus size={17} />
            Додати продукт
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        title="Додати до раціону"
        description={`Запис у щоденник на ${date.split('-').reverse().join('.')}`}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = entrySchema.safeParse({ foodId: selected?.id, date, meal, grams });
            if (!parsed.success) {
              toast.error(parsed.error.issues[0].message);
              return;
            }
            mutation.mutate(parsed.data);
          }}
        >
          {!food && (
            <>
              <div className="relative">
                <Search size={17} className="absolute left-3 top-3 text-muted-foreground" />
                <Input
                  aria-label="Пошук продукту"
                  className="pl-10"
                  placeholder="Назва продукту…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="max-h-48 space-y-1 overflow-y-auto">
                {products.isLoading ? (
                  <Loading />
                ) : products.error ? (
                  <ErrorState error={products.error} retry={() => products.refetch()} />
                ) : products.data?.items.length === 0 ? (
                  <p className="p-4 text-sm text-muted-foreground">
                    Нічого не знайдено. Додайте власний продукт у каталозі.
                  </p>
                ) : (
                  products.data?.items.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => {
                        setSelected(item);
                        setGrams(item.serving);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl p-3 text-left text-sm ${selected?.id === item.id ? 'bg-primary/10 text-primary' : 'hover:bg-muted'}`}
                    >
                      <span>{item.name}</span>
                      <span className="ml-3 whitespace-nowrap text-xs text-muted-foreground">
                        {item.calories} ккал
                      </span>
                    </button>
                  ))
                )}
              </div>
            </>
          )}
          {selected && (
            <div className="rounded-xl bg-muted p-3 text-sm font-medium">
              Обрано: {selected.name}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Прийом їжі">
              <Select value={meal} onChange={(e) => setMeal(e.target.value as EntryInput['meal'])}>
                {Object.entries(meals).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Порція, г">
              <Input
                type="number"
                min="1"
                max="3000"
                step="0.1"
                required
                value={grams || ''}
                onChange={(e) => setGrams(Number(e.target.value))}
              />
            </Field>
          </div>
          {macros && (
            <p className="rounded-xl bg-primary/5 p-3 text-xs leading-6 text-muted-foreground">
              <strong className="text-primary">{Math.round(macros.calories)} ккал</strong> · Б{' '}
              {macros.protein.toFixed(1)} г · Ж {macros.fat.toFixed(1)} г · В{' '}
              {macros.carbs.toFixed(1)} г
            </p>
          )}
          <Button type="submit" className="w-full" disabled={!selected || mutation.isPending}>
            {mutation.isPending ? 'Зберігаємо…' : 'Додати до щоденника'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export function FoodEditor({ food, children }: { food?: Food; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false),
    [selectedTags, setSelectedTags] = useState<string[]>(food?.tags || []);
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: (data: FoodInput) =>
      api(food ? `/api/foods/${food.id}` : '/api/foods', {
        method: food ? 'PUT' : 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await Promise.all(
        ['foods', 'recommendations'].map((key) => client.invalidateQueries({ queryKey: [key] })),
      );
      setOpen(false);
      toast.success(food ? 'Продукт оновлено' : 'Власний продукт створено');
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button>
            <Plus size={17} />
            Власний продукт
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        title={food ? 'Редагувати продукт' : 'Новий продукт'}
        description="Харчова цінність на 100 г. Дані можна взяти з етикетки."
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const parsed = foodSchema.safeParse({
              name: f.get('name'),
              category: f.get('category'),
              calories: Number(f.get('calories')),
              protein: Number(f.get('protein')),
              fat: Number(f.get('fat')),
              carbs: Number(f.get('carbs')),
              serving: Number(f.get('serving')),
              tags: selectedTags,
            });
            if (!parsed.success) {
              toast.error(parsed.error.issues[0].message);
              return;
            }
            mutation.mutate(parsed.data);
          }}
        >
          <Field label="Назва">
            <Input
              name="name"
              required
              minLength={2}
              maxLength={120}
              defaultValue={food?.name}
              placeholder="Наприклад, йогурт натуральний"
            />
          </Field>
          <Field label="Категорія">
            <Select name="category" defaultValue={food?.category || categories[0]}>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            {[
              ['calories', 'Калорії, ккал', 900],
              ['protein', 'Білки, г', 100],
              ['fat', 'Жири, г', 100],
              ['carbs', 'Вуглеводи, г', 100],
              ['serving', 'Типова порція, г', 1000],
            ].map(([key, label, max]) => (
              <Field key={key} label={String(label)}>
                <Input
                  name={String(key)}
                  type="number"
                  required
                  min={key === 'serving' ? 10 : 0}
                  max={max}
                  step="0.1"
                  defaultValue={
                    (food?.[key as keyof FoodInput] as number) ??
                    (key === 'serving' ? 100 : undefined)
                  }
                />
              </Field>
            ))}
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Містить / харчові теги</legend>
            <div className="flex flex-wrap gap-3">
              {tags.map((tag) => (
                <label key={tag} className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={selectedTags.includes(tag)}
                    onChange={(e) =>
                      setSelectedTags(
                        e.target.checked
                          ? [...selectedTags, tag]
                          : selectedTags.filter((t) => t !== tag),
                      )
                    }
                    className="accent-primary"
                  />
                  {tag}
                </label>
              ))}
            </div>
          </fieldset>
          <Button className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? 'Зберігаємо…' : 'Зберегти продукт'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
