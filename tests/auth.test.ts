import { describe, it, expect, vi, beforeEach } from 'vitest';
import { hashPassword, verifyPassword } from '@/server/auth/password';
import { credentialsSchema, LocalAuthService } from '@/server/auth/local-service';
const repo = vi.hoisted(() => ({ findSession: vi.fn(), deleteSession: vi.fn() }));
vi.mock('@/server/auth/repository', () => ({ authRepository: repo }));
describe('Local authentication', () => {
  beforeEach(() => vi.clearAllMocks());
  it('stores only a salted password hash and verifies the supplied password', async () => {
    const hash = await hashPassword('StrongPassword123');
    expect(hash).not.toContain('StrongPassword123');
    expect(await verifyPassword('StrongPassword123', hash)).toBe(true);
    expect(await verifyPassword('WrongPassword123', hash)).toBe(false);
    expect(await verifyPassword('StrongPassword123', 'broken')).toBe(false);
  });
  it('validates credentials and normalizes email', () => {
    expect(
      credentialsSchema.parse({ email: 'Student@Example.com', password: 'Password123' }).email,
    ).toBe('student@example.com');
    expect(credentialsSchema.safeParse({ email: 'bad', password: 'short' }).success).toBe(false);
    expect(
      credentialsSchema.safeParse({
        email: 'student@example.com',
        password: 'Password123',
        userId: 'forged',
      }).success,
    ).toBe(false);
  });
  it('rejects absent, malformed and expired sessions', async () => {
    const service = new LocalAuthService();
    expect(await service.getUser()).toBeNull();
    expect(await service.getUser('invalid')).toBeNull();
    expect(repo.findSession).not.toHaveBeenCalled();
    repo.findSession.mockResolvedValue({ accountId: 'alice', expiresAt: new Date(0) });
    expect(await service.getUser('a'.repeat(43))).toBeNull();
  });
  it('returns the owner of a live database session', async () => {
    repo.findSession.mockResolvedValue({
      accountId: 'alice',
      expiresAt: new Date(Date.now() + 60000),
    });
    expect(await new LocalAuthService().getUser('a'.repeat(43))).toEqual({ id: 'alice' });
    expect(repo.findSession.mock.calls[0][0]).not.toBe('a'.repeat(43));
  });
});
