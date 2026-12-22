'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Apple,
  Search,
  Plus,
  Pencil,
  Trash2,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { Heading, Loading, ErrorState, Empty } from '@/components/common';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Select, Field } from '@/components/ui/input';
import { FoodEditor, AddFoodDialog } from '@/components/food-dialogs';
import { categories } from '@/lib/constants';
import { api } from '@/lib/api';
import type { FoodPage } from '@/lib/types';
import { useDate } from '@/hooks/use-data';
export default function FoodsPage() {
  const [search, setSearch] = useState(''),
    [category, setCategory] = useState(''),
    [sort, setSort] = useState('name:asc'),
    [page, setPage] = useState(1),
    [filters, setFilters] = useState(false),
    [maxCalories, setMaxCalories] = useState(''),
    [minProtein, setMinProtein] = useState(''),
    [maxFat, setMaxFat] = useState(''),
    [maxCarbs, setMaxCarbs] = useState(''),
    [date] = useDate();
  const client = useQueryClient();
  const params = new URLSearchParams({
    search,
    sort: sort.split(':')[0],
    order: sort.split(':')[1],
    page: String(page),
  });
  if (category) params.set('category', category);
  if (maxCalories) params.set('maxCalories', maxCalories);
  if (minProtein) params.set('minProtein', minProtein);
  if (maxFat) params.set('maxFat', maxFat);
  if (maxCarbs) params.set('maxCarbs', maxCarbs);
  const query = useQuery({
    queryKey: ['foods', params.toString()],
    queryFn: () => api<FoodPage>(`/api/foods?${params}`),
  });
  const deletion = useMutation({
    mutationFn: (id: string) => api(`/api/foods/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await Promise.all(
        ['foods', 'recommendations'].map((k) => client.invalidateQueries({ queryKey: [k] })),
      );
      toast.success('Продукт прибрано з каталогу. Історію збережено.');
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <>
      <Heading
        eyebrow="Знайте, що у вашій тарілці"
        title="Каталог продуктів"
        description="Харчова цінність, зрозумілий вибір та ваші власні продукти."
      >
        <FoodEditor />
      </Heading>
      <Card className="mb-6">
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-48 flex-1">
            <Search size={18} className="absolute left-3 top-3 text-muted-foreground" />
            <Input
              aria-label="Пошук продуктів"
              placeholder="Знайти продукт…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-10"
            />
          </div>
          <Select
            aria-label="Сортування"
            className="w-auto"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="name:asc">За назвою А–Я</option>
            <option value="calories:asc">Менше калорій</option>
            <option value="calories:desc">Більше калорій</option>
            <option value="protein:desc">Більше білка</option>
            <option value="fat:asc">Менше жирів</option>
            <option value="carbs:asc">Менше вуглеводів</option>
          </Select>
          <Button variant="outline" onClick={() => setFilters(!filters)} aria-expanded={filters}>
            <SlidersHorizontal size={16} />
            Фільтри
          </Button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {['', ...categories].map((c) => (
            <button
              key={c}
              onClick={() => {
                setCategory(c);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-2 text-xs transition ${category === c ? 'bg-primary text-primary-foreground' : 'bg-muted/60 text-muted-foreground hover:bg-muted'}`}
            >
              {c || 'Усі продукти'}
            </button>
          ))}
        </div>
        {filters && (
          <div className="mt-5 grid gap-4 border-t pt-5 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ['Максимум ккал / 100 г', maxCalories, setMaxCalories, 900],
              ['Мінімум білка / 100 г', minProtein, setMinProtein, 100],
              ['Максимум жирів / 100 г', maxFat, setMaxFat, 100],
              ['Максимум вуглеводів / 100 г', maxCarbs, setMaxCarbs, 100],
            ].map(([label, value, setter, max]) => (
              <Field key={String(label)} label={String(label)}>
                <Input
                  type="number"
                  min="0"
                  max={Number(max)}
                  value={String(value)}
                  placeholder="Без обмежень"
                  onChange={(e) => {
                    (setter as (value: string) => void)(e.target.value);
                    setPage(1);
                  }}
                />
              </Field>
            ))}
          </div>
        )}
      </Card>
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorState error={query.error} retry={() => query.refetch()} />
      ) : (
        <>
          <div className="mb-4 flex items-center justify-between text-xs text-muted-foreground">
            <p>Знайдено: {query.data?.total ?? 0}</p>
            <p>КБЖУ на 100 г</p>
          </div>
          {query.data?.items.length === 0 ? (
            <Card>
              <Empty
                title="Поки нічого не знайшли"
                description="Змініть пошуковий запит або створіть власний продукт."
              >
                <FoodEditor />
              </Empty>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
              {query.data?.items.map((food) => (
                <Card key={food.id}>
                  <div className="mb-4 flex items-start gap-3">
                    <span className="rounded-xl bg-primary/7 p-3 text-primary">
                      <Apple size={23} strokeWidth={1.5} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="mb-1 text-[10px] text-muted-foreground">
                        {food.category}
                        {food.ownerId ? ' · Власний' : ''}
                      </p>
                      <h2 className="text-sm font-semibold">{food.name}</h2>
                    </div>
                    {food.ownerId && (
                      <div className="flex">
                        <FoodEditor food={food}>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Редагувати ${food.name}`}
                          >
                            <Pencil size={14} />
                          </Button>
                        </FoodEditor>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Прибрати ${food.name}`}
                          disabled={deletion.isPending}
                          onClick={() => deletion.mutate(food.id)}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    )}
                  </div>
                  <div className="mb-4 flex items-baseline gap-1">
                    <strong className="text-2xl font-semibold">{food.calories}</strong>
                    <span className="text-xs text-muted-foreground">ккал</span>
                  </div>
                  <div className="mb-5 grid grid-cols-3 divide-x rounded-xl bg-muted/60 py-3 text-center">
                    {[
                      ['Білки', food.protein, 'text-[#9d8ac4]'],
                      ['Жири', food.fat, 'text-[#bd9148]'],
                      ['Вуглеводи', food.carbs, 'text-[#689bad]'],
                    ].map(([label, value, color]) => (
                      <div key={label}>
                        <p className={`text-sm font-medium ${color}`}>{value} г</p>
                        <p className="mt-1 text-[10px] text-muted-foreground">{label}</p>
                      </div>
                    ))}
                  </div>
                  <AddFoodDialog date={date} food={food}>
                    <Button className="w-full" variant="outline">
                      <Plus size={15} />
                      До щоденника
                    </Button>
                  </AddFoodDialog>
                </Card>
              ))}
            </div>
          )}
          <div className="mt-6 flex items-center justify-center gap-3">
            <Button
              variant="outline"
              size="icon"
              aria-label="Попередня сторінка"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft size={16} />
            </Button>
            <span className="text-xs text-muted-foreground">
              {page} / {Math.max(1, query.data?.pages || 1)}
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label="Наступна сторінка"
              disabled={page >= (query.data?.pages || 1)}
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight size={16} />
            </Button>
          </div>
        </>
      )}
    </>
  );
}
