import { beforeEach, describe, expect, it, vi } from 'vitest';
const mock = vi.hoisted(() => ({
  profile: { findUnique: vi.fn() },
  food: { findFirst: vi.fn(), updateMany: vi.fn() },
  diaryEntry: { findMany: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn(), create: vi.fn() },
}));
vi.mock('@/lib/db', () => ({ db: mock }));
import { DiaryRepository, FoodRepository } from '@/server/repositories';
describe('Repository tenant isolation', () => {
  beforeEach(() => vi.clearAllMocks());
  it('limits food reads to public or owned, non-archived records', async () => {
    await new FoodRepository().find('alice', 'food');
    expect(mock.food.findFirst).toHaveBeenCalledWith({
      where: { id: 'food', archived: false, OR: [{ ownerId: null }, { ownerId: 'alice' }] },
    });
  });
  it('cannot archive another user’s food', async () => {
    await new FoodRepository().archive('alice', 'foreign');
    expect(mock.food.updateMany).toHaveBeenCalledWith({
      where: { id: 'foreign', ownerId: 'alice', archived: false },
      data: { archived: true },
    });
  });
  it('scopes diary reads and modifications by authenticated user', async () => {
    const repo = new DiaryRepository();
    await repo.list('alice', '2026-12-21');
    await repo.update('alice', 'entry', { grams: 125, meal: 'DINNER' });
    await repo.delete('alice', 'entry');
    expect(mock.diaryEntry.findMany.mock.calls[0][0].where.userId).toBe('alice');
    expect(mock.diaryEntry.updateMany.mock.calls[0][0].where).toEqual({
      id: 'entry',
      userId: 'alice',
    });
    expect(mock.diaryEntry.deleteMany).toHaveBeenCalledWith({
      where: { id: 'entry', userId: 'alice' },
    });
  });
  it('stores nutrition snapshot independently of mutable products', async () => {
    await new DiaryRepository().create(
      'alice',
      { foodId: 'food', date: '2026-12-21', meal: 'LUNCH', grams: 200 },
      { name: 'Гречка', calories: 110, protein: 4.2, fat: 1.1, carbs: 21.3 },
    );
    expect(mock.diaryEntry.create.mock.calls[0][0].data).toMatchObject({
      userId: 'alice',
      name: 'Гречка',
      calories: 110,
      grams: 200,
      date: new Date('2026-12-21'),
    });
  });
});
