import { test, expect } from '@playwright/test';
test('private pages redirect guests to real login', async ({ page, request }) => {
  for (const route of ['dashboard', 'profile', 'foods', 'diary', 'recommendations', 'statistics']) {
    await page.goto(`/${route}`);
    await expect(page).toHaveURL(/login/);
    await expect(page.getByRole('button', { name: 'Увійти', exact: true })).toBeVisible();
  }
  const response = await request.get('/api/profile');
  expect(response.status()).toBe(401);
  expect(response.headers()['cache-control']).toBe('private, no-store');
});
test('local registration and recovery are available on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/register');
  await expect(page.getByRole('button', { name: 'Створити обліковий запис' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto('/forgot-password');
  await expect(page.getByLabel('Код відновлення', { exact: false })).toBeVisible();
});
test('authentication rejects cross-origin mutation and bad input', async ({ request }) => {
  const response = await request.post('/api/auth/register', {
    headers: { Origin: 'https://other.invalid' },
    data: { email: 'test@example.test', password: 'test123456' },
  });
  expect(response.status()).toBe(403);
  const invalid = await request.post('/api/auth/register', {
    headers: { Origin: 'http://localhost:3000' },
    data: { email: 'invalid', password: 'short' },
  });
  expect(invalid.status()).toBe(400);
});
