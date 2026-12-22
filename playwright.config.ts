import { defineConfig } from '@playwright/test';
import { loadEnvFile } from 'node:process';
import { existsSync } from 'node:fs';
if (existsSync('.env')) loadEnvFile('.env');
export default defineConfig({
  testDir: './tests/browser',
  use: { baseURL: 'http://localhost:3000', headless: true, reducedMotion: 'reduce' },
  workers: 1,
  reporter: 'list',
  webServer: {
    command: 'npm run local',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 60000,
  },
});
