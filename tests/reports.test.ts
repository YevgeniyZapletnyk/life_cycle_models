import { describe, it, expect } from 'vitest';
import { statisticsCsv } from '@/domain/reports';
describe('CSV reports', () => {
  it('distinguishes missing records from zero and includes weight', () => {
    const csv = statisticsCsv({
      daily: [
        { date: '2026-12-20', calories: 0, protein: 0, fat: 0, carbs: 0, hasEntries: false },
        { date: '2026-12-21', calories: 0, protein: 0, fat: 0, carbs: 0, hasEntries: true },
      ],
      weights: [{ date: '2026-12-21', weight: 65.5 }],
      targets: { calories: 2000, protein: 125, fat: 67, carbs: 225 },
      loggedDays: 1,
      averageCalories: 0,
    });
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"2026-12-20";"";"";"";"";"";"Ні"');
    expect(csv).toContain('"2026-12-21";"0,0";"0,0";"0,0";"0,0";"65,5";"Так"');
  });
});
