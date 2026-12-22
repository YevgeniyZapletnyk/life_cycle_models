import { db } from '@/lib/db';
export class AuthRepository {
  findAccount(email: string) {
    return db.account.findUnique({ where: { email } });
  }
  createAccount(
    data: { email: string; passwordHash: string; recoveryHash: string },
    session: { tokenHash: string; expiresAt: Date },
  ) {
    return db.account.create({
      data: { ...data, sessions: { create: session } },
      select: { id: true },
    });
  }
  createSession(accountId: string, tokenHash: string, expiresAt: Date) {
    return db.session.create({ data: { accountId, tokenHash, expiresAt } });
  }
  findSession(tokenHash: string) {
    return db.session.findUnique({
      where: { tokenHash },
      select: { accountId: true, expiresAt: true },
    });
  }
  deleteSession(tokenHash: string) {
    return db.session.deleteMany({ where: { tokenHash } });
  }
  async recover(
    accountId: string,
    oldRecoveryHash: string,
    passwordHash: string,
    recoveryHash: string,
  ) {
    return db.$transaction(async (tx) => {
      const result = await tx.account.updateMany({
        where: { id: accountId, recoveryHash: oldRecoveryHash },
        data: { passwordHash, recoveryHash },
      });
      if (result.count) await tx.session.deleteMany({ where: { accountId } });
      return result.count;
    });
  }
  attempt(key: string, expiresAt: Date) {
    return db.authThrottle.upsert({
      where: { key },
      create: { key, expiresAt },
      update: { attempts: { increment: 1 } },
    });
  }
  async cleanup() {
    const now = new Date();
    await db.$transaction([
      db.authThrottle.deleteMany({ where: { expiresAt: { lt: now } } }),
      db.session.deleteMany({ where: { expiresAt: { lt: now } } }),
    ]);
  }
}
export const authRepository = new AuthRepository();
