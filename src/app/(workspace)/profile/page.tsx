'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { UserRound, Target, Check, Info } from 'lucide-react';
import { toast } from 'sonner';
import { useProfile } from '@/hooks/use-data';
import { Heading, Loading, ErrorState } from '@/components/common';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Select, Field } from '@/components/ui/input';
import { profileSchema, type ProfileInput } from '@/lib/validation';
import { activities, goals, tags } from '@/lib/constants';
import { api } from '@/lib/api';
import type { ProfileData } from '@/lib/types';
import { calculateTargets } from '@/domain/nutrition';
function ProfileForm({ data }: { data: ProfileData }) {
  const client = useQueryClient(),
    [goal, setGoal] = useState<ProfileInput['goal']>(data.profile?.goal ?? 'MAINTAIN'),
    [exclusions, setExclusions] = useState<string[]>(data.profile?.exclusions ?? []),
    [preview, setPreview] = useState(data.targets);
  const mutation = useMutation({
    mutationFn: (input: ProfileInput) =>
      api<ProfileData>('/api/profile', { method: 'PUT', body: JSON.stringify(input) }),
    onSuccess: async (result) => {
      client.setQueryData(['profile'], result);
      await Promise.all(
        ['diary', 'statistics', 'recommendations'].map((k) =>
          client.invalidateQueries({ queryKey: [k] }),
        ),
      );
      setPreview(result.targets);
      toast.success('Профіль збережено. Добову норму оновлено.');
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget),
          parsed = profileSchema.safeParse({
            name: f.get('name'),
            age: Number(f.get('age')),
            sex: f.get('sex'),
            height: Number(f.get('height')),
            weight: Number(f.get('weight')),
            activity: f.get('activity'),
            goal,
            exclusions,
            timezone: f.get('timezone'),
          });
        if (!parsed.success) {
          toast.error(parsed.error.issues[0].message);
          return;
        }
        setPreview(calculateTargets(parsed.data));
        mutation.mutate(parsed.data);
      }}
      className="grid items-start gap-6 xl:grid-cols-[1.5fr_1fr]"
    >
      <div className="space-y-6">
        <Card>
          <h2 className="mb-6 flex items-center gap-2 font-semibold">
            <UserRound size={18} className="text-primary" />
            Познайомимося ближче
          </h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Ім’я">
              <Input
                name="name"
                required
                minLength={2}
                maxLength={80}
                placeholder="Як до вас звертатися?"
                defaultValue={data.profile?.name}
                autoComplete="given-name"
              />
            </Field>
            <Field label="Вік, років">
              <Input
                name="age"
                type="number"
                required
                min="18"
                max="80"
                placeholder="18–80"
                defaultValue={data.profile?.age}
              />
            </Field>
            <Field label="Стать для формули розрахунку">
              <Select name="sex" defaultValue={data.profile?.sex ?? 'FEMALE'}>
                <option value="FEMALE">Жіноча</option>
                <option value="MALE">Чоловіча</option>
              </Select>
            </Field>
            <Field label="Зріст, см">
              <Input
                name="height"
                type="number"
                required
                min="120"
                max="230"
                step="0.1"
                placeholder="Наприклад, 170"
                defaultValue={data.profile?.height}
              />
            </Field>
            <Field label="Поточна вага, кг">
              <Input
                name="weight"
                type="number"
                required
                min="35"
                max="300"
                step="0.1"
                placeholder="Наприклад, 65"
                defaultValue={data.profile?.weight}
              />
            </Field>
            <Field label="Фізична активність">
              <Select name="activity" defaultValue={data.profile?.activity ?? 'LIGHT'}>
                {Object.entries(activities).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Часовий пояс" hint="Визначає поточний день у вашому щоденнику.">
                <Input
                  name="timezone"
                  required
                  defaultValue={data.profile?.timezone ?? 'Europe/Kyiv'}
                  placeholder="Europe/Kyiv"
                />
              </Field>
            </div>
          </div>
        </Card>
        <Card>
          <h2 className="mb-2 flex items-center gap-2 font-semibold">
            <Target size={18} className="text-primary" />
            Ваша ціль
          </h2>
          <p className="mb-5 text-xs text-muted-foreground">
            Оберіть напрямок — ми розрахуємо орієнтир.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {Object.entries(goals).map(([k, v]) => (
              <label
                key={k}
                className={`relative cursor-pointer rounded-xl border p-4 text-sm ${goal === k ? 'border-primary bg-primary/5 text-primary' : ''}`}
              >
                <input
                  type="radio"
                  name="goal"
                  value={k}
                  checked={goal === k}
                  onChange={() => setGoal(k as ProfileInput['goal'])}
                  className="sr-only peer"
                />
                <span className="peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-primary">
                  {v}
                </span>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {k === 'LOSE'
                    ? 'Помірний дефіцит · −15%'
                    : k === 'GAIN'
                      ? 'Помірний профіцит · +10%'
                      : 'Енергетичний баланс'}
                </p>
                {goal === k && <Check size={13} className="absolute right-2 top-2" />}
              </label>
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="font-semibold">Харчові виключення</h2>
          <p className="mb-4 mt-2 text-xs text-muted-foreground">
            Не рекомендувати продукти з обраними тегами. Перевіряйте склад на етикетці.
          </p>
          <div className="flex flex-wrap gap-3">
            {tags.map((tag) => (
              <label
                key={tag}
                className="flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs"
              >
                <input
                  type="checkbox"
                  className="accent-primary"
                  checked={exclusions.includes(tag)}
                  onChange={(e) =>
                    setExclusions(
                      e.target.checked ? [...exclusions, tag] : exclusions.filter((t) => t !== tag),
                    )
                  }
                />
                {tag}
              </label>
            ))}
          </div>
        </Card>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Зберігаємо…' : 'Зберегти та розрахувати норму'}
        </Button>
      </div>
      <div className="space-y-5">
        <Card className="bg-primary/5">
          <span className="mb-4 inline-flex rounded-xl bg-primary/10 p-3 text-primary">
            <Target size={23} />
          </span>
          <h2 className="text-lg font-semibold">Ваш добовий орієнтир</h2>
          {preview ? (
            <>
              <p className="mb-6 mt-5 text-4xl font-semibold tracking-tight">
                {preview.calories}
                <span className="ml-2 text-sm font-normal text-muted-foreground">ккал</span>
              </p>
              <div className="space-y-3">
                {[
                  ['Білки', preview.protein, '#9d8ac4'],
                  ['Жири', preview.fat, '#e3b15d'],
                  ['Вуглеводи', preview.carbs, '#77a7b9'],
                ].map(([label, value, color]) => (
                  <div key={label} className="flex items-center gap-2 border-t pt-3 text-sm">
                    <span className="h-2 w-2 rounded-full" style={{ background: String(color) }} />
                    {label}
                    <strong className="ml-auto font-medium">{value} г</strong>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Заповніть профіль і збережіть його, щоб отримати персональний розрахунок.
            </p>
          )}
        </Card>
        <div className="flex gap-3 px-2 text-xs leading-relaxed text-muted-foreground">
          <Info size={18} className="shrink-0" />
          <p>
            Оцінка за формулою Mifflin–St Jeor для дорослих 18–80 років. Це орієнтир, а не медичне
            призначення. За вагітності, захворювань або спеціальних харчових потреб план слід
            узгодити з фахівцем.
          </p>
        </div>
      </div>
    </form>
  );
}
export default function ProfilePage() {
  const query = useProfile();
  return (
    <>
      <Heading
        eyebrow="Індивідуальний підхід"
        title="Мій профіль"
        description="Розкажіть про себе, щоб ваш план відповідав вашим потребам."
      />
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorState error={query.error} retry={() => query.refetch()} />
      ) : (
        query.data && <ProfileForm data={query.data} key={query.data.profile?.id ?? 'new'} />
      )}
    </>
  );
}
