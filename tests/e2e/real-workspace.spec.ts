import { test, expect, type APIRequestContext } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { createdAccounts, cleanupAccounts } from '../helpers/accounts';
test.afterEach(cleanupAccounts);
const headers = { Origin: 'http://localhost:3000' };
const password = 'TestPass!2026Nutriplan';
const profile = {
  name: 'Тестовий студент',
  age: 25,
  sex: 'MALE',
  height: 180,
  weight: 78,
  activity: 'MODERATE',
  goal: 'MAINTAIN',
  exclusions: ['Молоко'],
  timezone: 'Europe/Kyiv',
};
async function register(api: APIRequestContext) {
  const email = `e2e-${randomUUID()}@example.test`;
  createdAccounts.push(email);
  const response = await api.post('/api/auth/register', { headers, data: { email, password } });
  expect(response.ok()).toBe(true);
  return { email, ...(await response.json()) };
}
test('real registration, profile, products, diary, recommendations, report and login', async ({
  page,
  context,
}) => {
  const email = `e2e-${randomUUID()}@example.test`;
  createdAccounts.push(email);
  await page.goto('/register');
  await page.getByLabel('Електронна пошта').fill(email);
  await page.getByLabel('Пароль', { exact: false }).fill(password);
  await page.getByRole('button', { name: 'Створити обліковий запис' }).click();
  await expect(page.getByTestId('recovery-code')).toBeVisible();
  await page.getByRole('link', { name: 'Код збережено — заповнити профіль' }).click();
  await page.getByLabel('Ім’я', { exact: true }).fill(profile.name);
  await page.getByLabel('Вік, років').fill('25');
  await page.getByLabel('Стать для формули розрахунку').selectOption('MALE');
  await page.getByLabel('Зріст, см').fill('180');
  await page.getByLabel('Поточна вага, кг').fill('78');
  await page.getByRole('button', { name: 'Зберегти та розрахувати норму' }).click();
  await expect(page.getByText('Профіль збережено. Добову норму оновлено.')).toBeVisible();
  await page.getByRole('link', { name: 'Продукти', exact: true }).click();
  await expect(page.getByText('Знайдено: 36')).toBeVisible();
  await page.screenshot({ path: '.local/screenshots/catalog-real.png', fullPage: true });
  await page.getByRole('textbox', { name: 'Пошук продуктів' }).fill('гречка');
  await expect(page.getByRole('heading', { name: 'Гречка, варена', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'До щоденника', exact: true }).first().click();
  await page.getByLabel('Порція, г').fill('150');
  await page.getByRole('button', { name: 'Додати до щоденника' }).click();
  await page.getByRole('link', { name: 'Щоденник', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Редагувати Гречка, варена' })).toBeVisible();
  await page.getByRole('button', { name: 'Редагувати Гречка, варена' }).click();
  await page.getByLabel('Порція, г').fill('200');
  await page.getByRole('button', { name: 'Зберегти', exact: true }).click();
  await expect(page.getByText(/200 г · 220 ккал/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/200 г · 220 ккал/)).toBeVisible();
  await page.getByRole('link', { name: 'Рекомендації', exact: true }).click();
  await expect(page.getByText('Найкраще підходять зараз')).toBeVisible();
  await page.getByText('Чому ця рекомендація?', { exact: true }).first().click();
  await expect(page.getByText(/Базова оцінка 55/).first()).toBeVisible();
  await page.getByRole('link', { name: 'Статистика', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Експорт CSV' }).click();
  expect((await download).suggestedFilename()).toMatch(/nutriplan.*\.csv/);
  const session = (await context.cookies()).find((c) => c.name === 'nutriplan_session');
  expect(session?.httpOnly).toBe(true);
  await page.getByRole('button', { name: 'Вийти', exact: true }).click();
  await expect(page).toHaveURL(/login/);
  await page.getByLabel('Електронна пошта').fill(email);
  await page.getByLabel('Пароль', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Увійти', exact: true }).click();
  await expect(page).toHaveURL(/dashboard/);
  await page.getByRole('link', { name: 'Щоденник', exact: true }).click();
  await expect(page.getByText(/200 г · 220 ккал/)).toBeVisible();
  await page.getByRole('button', { name: 'Видалити Гречка, варена' }).click();
  await expect(page.getByRole('button', { name: 'Видалити Гречка, варена' })).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('real API isolates accounts, validates data and recovers access', async ({ playwright }) => {
  const alice = await playwright.request.newContext({ baseURL: 'http://localhost:3000' }),
    bob = await playwright.request.newContext({ baseURL: 'http://localhost:3000' });
  try {
    const account = await register(alice);
    await register(bob);
    expect((await alice.put('/api/profile', { headers, data: profile })).ok()).toBe(true);
    expect((await bob.put('/api/profile', { headers, data: profile })).ok()).toBe(true);
    expect(
      (await alice.put('/api/profile', { headers, data: { ...profile, age: 10 } })).status(),
    ).toBe(400);
    const foodData = {
      name: 'Власний E2E продукт',
      category: 'Інше',
      calories: 100,
      protein: 10,
      fat: 4,
      carbs: 6,
      serving: 100,
      tags: [],
    };
    const foodResponse = await alice.post('/api/foods', { headers, data: foodData });
    expect(foodResponse.ok()).toBe(true);
    const food = await foodResponse.json();
    expect((await bob.delete(`/api/foods/${food.id}`, { headers })).status()).toBe(404);
    expect((await (await bob.get('/api/foods?search=Власний%20E2E')).json()).total).toBe(0);
    expect(
      (
        await alice.put(`/api/foods/${food.id}`, { headers, data: { ...foodData, calories: 120 } })
      ).ok(),
    ).toBe(true);
    const entryResponse = await alice.post('/api/diary', {
      headers,
      data: { foodId: food.id, date: '2026-12-21', meal: 'LUNCH', grams: 200 },
    });
    expect(entryResponse.ok()).toBe(true);
    const entry = await entryResponse.json();
    expect((await bob.delete(`/api/diary/${entry.id}`, { headers })).status()).toBe(404);
    expect(
      (
        await bob.post('/api/diary', {
          headers,
          data: { foodId: food.id, date: '2026-12-21', meal: 'LUNCH', grams: 100 },
        })
      ).status(),
    ).toBe(404);
    expect(
      (
        await alice.post('/api/diary', {
          headers,
          data: { foodId: food.id, date: '2026-02-30', meal: 'LUNCH', grams: -5 },
        })
      ).status(),
    ).toBe(400);
    const recommendations = await (await alice.get('/api/recommendations?date=2026-12-21')).json();
    expect(
      recommendations.recommendations.every(
        (r: { food: { tags: string[] }; macros: { calories: number } }) =>
          !r.food.tags.includes('Молоко') &&
          r.macros.calories <= recommendations.remaining.calories,
      ),
    ).toBe(true);
    expect((await alice.delete(`/api/foods/${food.id}`, { headers })).ok()).toBe(true);
    const diary = await (await alice.get('/api/diary?date=2026-12-21')).json();
    expect(diary.totals.calories).toBe(240);
    expect(
      (
        await alice.post('/api/weights', { headers, data: { date: '2026-12-21', weight: 77 } })
      ).ok(),
    ).toBe(true);
    expect(
      (
        await alice.post('/api/weights', {
          headers: { Origin: 'https://other.invalid' },
          data: { date: '2026-12-21', weight: 75 },
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await alice.post('/api/auth/recover', {
          headers,
          data: { email: account.email, password: 'NewPassword!123', recoveryCode: 'x'.repeat(43) },
        })
      ).status(),
    ).toBe(400);
    const recovery = await bob.post('/api/auth/recover', {
      headers,
      data: {
        email: account.email,
        password: 'NewPassword!123',
        recoveryCode: account.recoveryCode,
      },
    });
    expect(recovery.ok()).toBe(true);
    expect((await alice.get('/api/profile')).status()).toBe(401);
    expect(
      (
        await alice.post('/api/auth/login', { headers, data: { email: account.email, password } })
      ).status(),
    ).toBe(401);
    expect(
      (
        await alice.post('/api/auth/login', {
          headers,
          data: { email: account.email, password: 'NewPassword!123' },
        })
      ).ok(),
    ).toBe(true);
    expect(
      (
        await alice.post('/api/auth/recover', {
          headers,
          data: { email: account.email, password, recoveryCode: account.recoveryCode },
        })
      ).status(),
    ).toBe(400);
  } finally {
    await alice.dispose();
    await bob.dispose();
  }
});
