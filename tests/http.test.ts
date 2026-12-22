import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
const auth = vi.hoisted(() => ({ getUser: vi.fn(), configured: vi.fn() }));
vi.mock('@/lib/auth-config', () => ({ authenticationConfigured: auth.configured }));
vi.mock('@/server/auth/provider', () => ({ authProvider: () => ({ getUser: auth.getUser }) }));
import { handle } from '@/server/http';
import { z } from 'zod';
describe('API authentication and request boundaries', () => {
  beforeEach(() => {
    vi.stubEnv('DATABASE_URL', 'postgresql://test');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://localhost:3000');
    auth.configured.mockReturnValue(true);
    auth.getUser.mockResolvedValue({ id: 'verified-user' });
  });
  afterEach(() => vi.unstubAllEnvs());
  it('accepts the loopback alias only for a local installation on the same port', async () => {
    const action = vi.fn().mockResolvedValue({ ok: true });
    expect(
      (
        await handle(
          new Request('http://localhost:3000/api/profile', {
            method: 'PUT',
            headers: { Origin: 'http://127.0.0.1:3000' },
          }),
          action,
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await handle(
          new Request('http://localhost:3000/api/profile', {
            method: 'PUT',
            headers: { Origin: 'http://127.0.0.1:4000' },
          }),
          action,
        )
      ).status,
    ).toBe(403);
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://app.example.com');
    expect(
      (
        await handle(
          new Request('https://app.example.com/api/profile', {
            method: 'PUT',
            headers: { Origin: 'http://127.0.0.1:3000' },
          }),
          action,
        )
      ).status,
    ).toBe(403);
  });
  it('never executes business action without a verified session', async () => {
    auth.getUser.mockResolvedValue(null);
    const action = vi.fn();
    const res = await handle(new Request('http://localhost:3000/api/profile'), action);
    expect(res.status).toBe(401);
    expect(action).not.toHaveBeenCalled();
  });
  it('rejects cross-origin and missing-origin mutations', async () => {
    for (const headers of [new Headers({ origin: 'https://evil.example' }), new Headers()]) {
      const action = vi.fn();
      const res = await handle(
        new Request('http://localhost:3000/api/profile', { method: 'PUT', headers }),
        action,
      );
      expect(res.status).toBe(403);
      expect(action).not.toHaveBeenCalled();
    }
  });
  it('uses identity from Supabase and prevents caching', async () => {
    const action = vi.fn().mockResolvedValue({ ok: true });
    const res = await handle(
      new Request('http://localhost:3000/api/profile', {
        method: 'PUT',
        headers: { origin: 'http://localhost:3000' },
      }),
      action,
    );
    expect(res.status).toBe(200);
    expect(action).toHaveBeenCalledWith('verified-user');
    expect(res.headers.get('Cache-Control')).toBe('private, no-store');
  });
  it('returns validation errors as 400 and hides unexpected details', async () => {
    const invalid = await handle(new Request('http://localhost:3000/api/profile'), async () =>
      z.number().parse('bad'),
    );
    expect(invalid.status).toBe(400);
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failed = await handle(new Request('http://localhost:3000/api/profile'), async () => {
      throw new Error('secret-db-password');
    });
    expect(failed.status).toBe(500);
    expect(await failed.text()).not.toContain('secret-db-password');
    log.mockRestore();
  });
});
