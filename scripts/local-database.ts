import { ManagedPostgres } from './managed-postgres';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { initializePostgres } from './initialize-postgres';
// Development-only PostgreSQL, bound to loopback. Persistent storage stays in the workspace.
const databaseDir = path.resolve('.local/postgres');
const pg = new ManagedPostgres({
  databaseDir,
  user: 'nutriplan',
  password: process.env.LOCAL_DATABASE_PASSWORD || 'local_dev_password',
  port: 5432,
});
let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  await pg.stop();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
async function main() {
  if (!existsSync(path.join(databaseDir, 'PG_VERSION')))
    await initializePostgres(
      databaseDir,
      'nutriplan',
      process.env.LOCAL_DATABASE_PASSWORD || 'local_dev_password',
    );
  await pg.start();
  const client = pg.getPgClient();
  await client.connect();
  try {
    const result = await client.query("SELECT 1 FROM pg_database WHERE datname = 'nutriplan'");
    if (!result.rowCount) await pg.createDatabase('nutriplan');
  } finally {
    await client.end();
  }
  console.log(
    'PostgreSQL готовий: 127.0.0.1:5432, база nutriplan. Залиште це вікно відкритим. Ctrl+C — зупинка зі збереженням даних.',
  );
}
main().catch(async () => {
  console.error('Не вдалося запустити локальну базу. Перевірте, чи порт 5432 вільний.');
  await pg.stop().catch(() => {});
  process.exitCode = 1;
});
