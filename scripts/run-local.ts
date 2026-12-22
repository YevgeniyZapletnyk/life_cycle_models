import { existsSync, copyFileSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import path from 'node:path';
import { Client } from 'pg';
import { ManagedPostgres } from './managed-postgres';
import { initializePostgres } from './initialize-postgres';
if (!existsSync('.env')) copyFileSync('.env.example', '.env');
loadEnvFile('.env');
let pg: ManagedPostgres | undefined,
  app: ChildProcess | undefined,
  stopping = false;
async function run(args: string[]) {
  const child = spawn(process.execPath, args, {
    stdio: 'inherit',
    windowsHide: true,
    env: process.env,
  });
  const [code] = await once(child, 'exit');
  if (code !== 0) throw new Error(`Команда ${args[0]} завершилася з кодом ${code}.`);
}
async function stop() {
  if (stopping) return;
  stopping = true;
  // Next's detached worker process tree is owned by this launcher only.
  if (app && app.exitCode === null) {
    if (process.platform === 'win32' && app.pid) {
      const killer = spawn('taskkill', ['/pid', String(app.pid), '/t', '/f'], {
        windowsHide: true,
        stdio: 'ignore',
      });
      await once(killer, 'exit');
    } else app.kill('SIGTERM');
  }
  await pg?.stop();
}
async function main() {
  const appUrl = new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000');
  try {
    await fetch(appUrl, { signal: AbortSignal.timeout(1000) });
    console.log(`Сервер уже доступний: ${appUrl.origin}. Якщо це інша програма, звільніть порт.`);
    return;
  } catch {
    /* Start our application. */
  }
  const connection = process.env.DATABASE_URL;
  if (!connection) throw new Error('Вкажіть DATABASE_URL у .env.');
  const probe = new Client({ connectionString: connection, connectionTimeoutMillis: 2000 });
  try {
    await probe.connect();
    await probe.query('SELECT 1');
  } catch (error) {
    const url = new URL(connection);
    if (!['localhost', '127.0.0.1'].includes(url.hostname))
      throw new Error('Зовнішня PostgreSQL недоступна. Перевірте DATABASE_URL.');
    const code = (error as { code?: string }).code;
    if (code && !['ECONNREFUSED', '3D000'].includes(code))
      throw new Error('Не вдалося підключитися до PostgreSQL. Перевірте пароль і порт у .env.');
    const databaseDir = path.resolve('.local/postgres'),
      user = decodeURIComponent(url.username),
      password = decodeURIComponent(url.password);
    pg = new ManagedPostgres({ databaseDir, user, password, port: Number(url.port || 5432) });
    if (!existsSync(path.join(databaseDir, 'PG_VERSION')))
      await initializePostgres(databaseDir, user, password);
    if (code !== '3D000') await pg.start();
    const client = pg.getPgClient();
    await client.connect();
    try {
      const name = url.pathname.slice(1);
      const result = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
      if (!result.rowCount) await pg.createDatabase(name);
    } finally {
      await client.end();
    }
  } finally {
    await probe.end().catch(() => {});
  }
  await run(['node_modules/prisma/build/index.js', 'generate']);
  await run(['node_modules/prisma/build/index.js', 'migrate', 'deploy']);
  await run(['--import', 'tsx', 'prisma/seed.ts']);
  console.log(
    `\nNutriPlan готовий. Відкрийте ${appUrl.origin}\nЗареєструйте власний обліковий запис. Каталог уже завантажено.\nЗалиште термінал відкритим. Ctrl+C — зупинити.\n`,
  );
  app = spawn(
    process.execPath,
    [
      'node_modules/next/dist/bin/next',
      'dev',
      '--webpack',
      '--hostname',
      '127.0.0.1',
      '--port',
      appUrl.port || '3000',
    ],
    { stdio: 'inherit', windowsHide: true, env: process.env },
  );
  const [code] = await once(app, 'exit');
  if (!stopping && code !== 0) process.exitCode = 1;
}
process.on('SIGINT', () => {
  void stop();
});
process.on('SIGTERM', () => {
  void stop();
});
main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : 'Помилка запуску.');
    process.exitCode = 1;
  })
  .finally(stop);
