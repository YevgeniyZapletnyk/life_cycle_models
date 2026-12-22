import { PrismaClient } from '@prisma/client';
// Only explicitly tracked, randomly generated test identities are removed.
export const createdAccounts: string[] = [];
export async function cleanupAccounts() {
  const emails = createdAccounts.splice(0);
  if (!emails.length) return;
  if (emails.some((email) => !/^e2e-[a-f0-9-]{36}@example\.test$/.test(email)))
    throw new Error('Refusing to remove a non-test identity.');
  const db = new PrismaClient();
  try {
    const accounts = await db.account.findMany({
      where: { email: { in: emails } },
      select: { id: true },
    });
    const ids = accounts.map((a) => a.id);
    await db.$transaction([
      db.diaryEntry.deleteMany({ where: { userId: { in: ids } } }),
      db.food.deleteMany({ where: { ownerId: { in: ids } } }),
      db.weightEntry.deleteMany({ where: { userId: { in: ids } } }),
      db.profile.deleteMany({ where: { id: { in: ids } } }),
      db.account.deleteMany({ where: { id: { in: ids } } }),
    ]);
  } finally {
    await db.$disconnect();
  }
}
