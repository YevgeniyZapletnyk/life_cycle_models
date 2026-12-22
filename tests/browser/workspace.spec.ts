import { test, expect, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { createdAccounts, cleanupAccounts } from '../helpers/accounts';
test.afterEach(cleanupAccounts);
// Network fixtures exercise UI only. Production code never uses these records.
const food = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Гречка, варена',
  category: 'Крупи',
  calories: 110,
  protein: 4.2,
  fat: 1.1,
  carbs: 21.3,
  serving: 150,
  tags: [],
  ownerId: null,
};
const targets = { calories: 2100, protein: 131, fat: 70, carbs: 236 };
const profile = {
  id: '00000000-0000-4000-8000-000000000002',
  name: 'Олександра',
  age: 27,
  sex: 'FEMALE',
  height: 168,
  weight: 62,
  activity: 'MODERATE',
  goal: 'MAINTAIN',
  exclusions: [],
  timezone: 'Europe/Kyiv',
};
async function fixtures(page: Page) {
  const email = `e2e-${randomUUID()}@example.test`;
  createdAccounts.push(email);
  const registration = await page.request.post('/api/auth/register', {
    headers: { Origin: 'http://localhost:3000' },
    data: { email, password: 'FixturePassword!123' },
  });
  expect(registration.ok()).toBe(true);
  let entries: Record<string, unknown>[] = [];
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url()),
      method = route.request().method();
    let response: unknown = {};
    if (url.pathname === '/api/profile') response = { profile, targets };
    if (url.pathname === '/api/foods') response = { items: [food], total: 1, page: 1, pages: 1 };
    if (url.pathname === '/api/diary' && method === 'POST') {
      entries = [
        { ...food, ...route.request().postDataJSON(), id: '00000000-0000-4000-8000-000000000003' },
      ];
      response = entries[0];
    }
    if (url.pathname.startsWith('/api/diary/') && method === 'DELETE') entries = [];
    const totals = entries.length
      ? { calories: 165, protein: 6.3, fat: 1.65, carbs: 31.95 }
      : { calories: 0, protein: 0, fat: 0, carbs: 0 };
    if (url.pathname === '/api/diary' && method === 'GET')
      response = { entries, targets, totals, remaining: targets };
    if (url.pathname === '/api/recommendations')
      response = {
        entries,
        targets,
        totals,
        remaining: targets,
        recommendations: [
          {
            food,
            grams: 150,
            macros: { calories: 165, protein: 6.3, fat: 1.65, carbs: 31.95 },
            score: 72,
            focus: 'protein',
          },
        ],
      };
    if (url.pathname === '/api/statistics')
      response = {
        daily: [
          {
            date: '2026-12-19',
            calories: 1700,
            protein: 100,
            fat: 60,
            carbs: 190,
            hasEntries: true,
          },
          {
            date: '2026-12-20',
            calories: 1900,
            protein: 120,
            fat: 65,
            carbs: 200,
            hasEntries: true,
          },
          {
            date: '2026-12-21',
            calories: 165,
            protein: 6.3,
            fat: 1.65,
            carbs: 31.95,
            hasEntries: true,
          },
        ],
        targets,
        weights: [{ date: '2026-12-21', weight: 62 }],
        loggedDays: 3,
        averageCalories: 1255,
      };
    await route.fulfill({ json: response });
  });
}
test('diary form adds and removes a portion', async ({ page }) => {
  await fixtures(page);
  await page.goto('/diary');
  await page.getByRole('button', { name: 'Додати продукт', exact: true }).click();
  await page.getByRole('button', { name: /Гречка, варена/ }).click();
  await page.getByRole('button', { name: 'Додати до щоденника', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Видалити Гречка, варена' })).toBeVisible();
  await page.getByRole('button', { name: 'Видалити Гречка, варена' }).click();
  await expect(page.getByRole('button', { name: 'Видалити Гречка, варена' })).toHaveCount(0);
});
test('populated pages fit mobile and dashboard renders on desktop', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await fixtures(page);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/dashboard');
  await expect(page.getByText('Вітаємо, Олександра')).toBeVisible();
  await page.screenshot({ path: '.local/screenshots/dashboard-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  for (const url of ['dashboard', 'profile', 'foods', 'diary', 'recommendations', 'statistics']) {
    await page.goto(`/${url}`);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.getByText('Завантажуємо ваші дані…')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await page.screenshot({ path: '.local/screenshots/statistics-mobile.png', fullPage: true });
  expect(errors).toEqual([]);
});
