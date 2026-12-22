import { ManagedPostgres } from './managed-postgres';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { initializePostgres } from './initialize-postgres';
const port = 55439,
  databaseDir = path.join(tmpdir(), `nutriplan-test-pg-${Date.now()}`);
const pg = new ManagedPostgres({
  databaseDir,
  user: 'nutriplan_test',
  password: 'isolated_test_password',
  port,
});
process.env.DATABASE_URL = `postgresql://nutriplan_test:isolated_test_password@127.0.0.1:${port}/nutriplan_test`;
process.env.DIRECT_URL = process.env.DATABASE_URL;
function run(args: string[]) {
  const result = spawnSync(process.execPath, args, {
    stdio: 'inherit',
    env: process.env,
    windowsHide: true,
  });
  if (result.status !== 0) throw new Error(`Command failed: ${args[0]}`);
}
async function main() {
  await initializePostgres(databaseDir, 'nutriplan_test', 'isolated_test_password');
  await pg.start();
  await pg.createDatabase('nutriplan_test');
  run(['node_modules/prisma/build/index.js', 'migrate', 'deploy']);
  run(['--import', 'tsx', 'prisma/seed.ts']);
  const { db } = await import('../src/lib/db');
  const { profiles, foods, diary, weights } = await import('../src/server/repositories');
  const { profileSchema, foodQuerySchema } = await import('../src/lib/validation');
  const { localAuth } = await import('../src/server/auth/local-service');
  try {
    const alice = randomUUID(),
      bob = randomUUID();
    const registered = await localAuth.register({ email: 'persistence@example.test', password: 'PersistenceTest!123' });
    assert.equal((await localAuth.getUser(registered.token))?.id, registered.userId);
    const data = profileSchema.parse({
      name: 'Integration Alice',
      age: 30,
      sex: 'FEMALE',
      height: 170,
      weight: 65,
      activity: 'LIGHT',
      goal: 'MAINTAIN',
    });
    await profiles.save(alice, data);
    await profiles.save(bob, { ...data, name: 'Integration Bob' });
    assert.equal(await db.weightEntry.count({ where: { userId: alice } }), 1);
    assert.equal((await foods.list(alice, foodQuerySchema.parse({}))).total, 36);
    assert.equal((await foods.list(alice, foodQuerySchema.parse({ search: 'гречка' }))).total, 1);
    assert.equal((await foods.list(alice, foodQuerySchema.parse({ search: 'ГРЕЧКА' }))).total, 1);
    const food = await foods.create(alice, {
      name: 'Приватний продукт',
      category: 'Інше',
      calories: 100,
      protein: 10,
      fat: 4,
      carbs: 6,
      serving: 100,
      tags: [],
    });
    assert.equal(await foods.find(bob, food.id), null);
    assert.equal((await foods.archive(bob, food.id)).count, 0);
    assert.equal((await foods.list(bob, foodQuerySchema.parse({ search: 'Приватний' }))).total, 0);
    const entry = await diary.create(
      alice,
      { foodId: food.id, date: '2026-12-21', meal: 'LUNCH', grams: 150 },
      food,
    );
    assert.equal((await diary.list(bob, '2026-12-21')).length, 0);
    assert.equal((await diary.update(bob, entry.id, { grams: 5, meal: 'SNACK' })).count, 0);
    assert.equal((await diary.delete(bob, entry.id)).count, 0);
    await foods.update(alice, food.id, {
      name: 'Оновлений продукт',
      category: 'Інше',
      calories: 150,
      protein: 15,
      fat: 5,
      carbs: 10,
      serving: 100,
      tags: [],
    });
    assert.equal((await diary.list(alice, '2026-12-21'))[0].calories, 100);
    await foods.archive(alice, food.id);
    assert.equal(await foods.find(alice, food.id), null);
    assert.equal((await diary.list(alice, '2026-12-21')).length, 1);
    await weights.save(alice, '2026-12-20', 64);
    await weights.save(alice, '2026-12-20', 63.5);
    assert.equal((await weights.list(alice, '2026-12-20', '2026-12-20')).length, 1);
    await assert.rejects(() =>
      db.weightEntry.create({ data: { userId: alice, date: new Date('2026-12-19'), weight: -1 } }),
    );
    const rls = await db.$queryRaw<
      Array<{ relrowsecurity: boolean }>
    >`SELECT relrowsecurity FROM pg_class WHERE relname IN ('Profile', 'Food', 'DiaryEntry', 'WeightEntry')`;
    assert.equal(rls.length, 4);
    assert.ok(rls.every((r) => r.relrowsecurity));
    await db.$disconnect();
    await pg.stop();
    await pg.start();
    assert.equal((await localAuth.getUser(registered.token))?.id, registered.userId);
    await localAuth.logout(registered.token);
    assert.equal(await localAuth.getUser(registered.token), null);
    assert.equal((await diary.list(alice, '2026-12-21'))[0].name, 'Приватний продукт');
    await diary.delete(alice, entry.id);
    assert.equal((await diary.list(alice, '2026-12-21')).length, 0);
    console.log(
      'PASS: PostgreSQL migrations, seed, CRUD, tenant isolation, snapshots, SQL constraints, RLS, persistence after restart.',
    );
  } finally {
    await db.$disconnect();
  }
}
main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pg.stop());
