import { defineConfig } from '@playwright/test';
import { loadEnvFile } from 'node:process';
import { existsSync } from 'node:fs';
if (existsSync('.env')) loadEnvFile('.env');
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 90000,
  expect: { timeout: 15000 },
  workers: 1,
  use: {
    baseURL: 'http://localhost:3000',
    headless: true,
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  reporter: 'list',
});
