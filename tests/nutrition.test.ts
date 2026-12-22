import { describe, expect, it } from 'vitest';
import {
  calculateTargets,
  MaintenanceStrategy,
  WeightGainStrategy,
  WeightLossStrategy,
  portion,
  sumEntries,
  remainingMacros,
} from '@/domain/nutrition';
import { rankFoods } from '@/domain/recommendations';
import { dateSchema, profileSchema, entrySchema, foodSchema } from '@/lib/validation';
import { shiftDate } from '@/lib/utils';
const profile = profileSchema.parse({
  name: 'Тест',
  age: 30,
  sex: 'MALE',
  height: 180,
  weight: 80,
  activity: 'MODERATE',
  goal: 'MAINTAIN',
});
describe('Nutrition strategies', () => {
  it('uses distinct energy strategies', () => {
    expect(new MaintenanceStrategy().calculate(2000)).toBe(2000);
    expect(new WeightLossStrategy().calculate(2000)).toBe(1700);
    expect(new WeightGainStrategy().calculate(2000)).toBe(2200);
  });
  it('calculates Mifflin and conserves macro energy', () => {
    const t = calculateTargets(profile);
    expect(t.calories).toBe(2759);
    expect(t.protein * 4 + t.fat * 9 + t.carbs * 4).toBeCloseTo(t.calories, 0);
  });
  it('handles female sex and goal selection', () => {
    expect(calculateTargets({ ...profile, sex: 'FEMALE' }).calories).toBe(2502);
    expect(calculateTargets({ ...profile, goal: 'LOSE' }).calories).toBeLessThan(2759);
    expect(calculateTargets({ ...profile, goal: 'GAIN' }).calories).toBeGreaterThan(2759);
  });
  it('scales and sums quantities without intermediate rounding', () => {
    const food = { calories: 200, protein: 10, fat: 5, carbs: 20 };
    expect(portion(food, 150)).toEqual({ calories: 300, protein: 15, fat: 7.5, carbs: 30 });
    expect(
      sumEntries([
        { ...food, grams: 150 },
        { ...food, grams: 50 },
      ]).calories,
    ).toBe(400);
    expect(sumEntries([]).calories).toBe(0);
  });
  it('never recommends negative remaining intake', () => {
    expect(
      remainingMacros(
        { calories: 100, protein: 10, fat: 10, carbs: 10 },
        { calories: 200, protein: 20, fat: 20, carbs: 20 },
      ),
    ).toEqual({ calories: 0, protein: 0, fat: 0, carbs: 0 });
  });
});
describe('Recommendations', () => {
  const target = { calories: 2000, protein: 125, fat: 67, carbs: 225 },
    eaten = { calories: 1800, protein: 90, fat: 60, carbs: 210 };
  const foods = [
    {
      id: 'a',
      name: 'Йогурт',
      category: 'Молочні продукти',
      calories: 70,
      protein: 10,
      fat: 2,
      carbs: 4,
      serving: 200,
      tags: ['Молоко'],
    },
    {
      id: 'b',
      name: 'Нут',
      category: 'Бобові',
      calories: 160,
      protein: 9,
      fat: 3,
      carbs: 27,
      serving: 200,
      tags: [],
    },
  ];
  it('excludes restricted foods', () => {
    const result = rankFoods(foods, target, eaten, ['Молоко']);
    expect(result.map((r) => r.food.id)).toEqual(['b']);
  });
  it('caps portions by remaining energy', () => {
    const result = rankFoods(foods, target, eaten, []);
    expect(result.length).toBe(2);
    result.forEach((r) => {
      expect(r.macros.calories).toBeLessThanOrEqual(200);
      expect(r.score).toBeGreaterThanOrEqual(0);
      expect(r.score).toBeLessThanOrEqual(100);
    });
  });
  it('returns no options after target is met', () => {
    expect(rankFoods(foods, target, target, [])).toEqual([]);
  });
  it('handles empty candidates and zero-energy foods', () => {
    expect(rankFoods([], target, eaten, [])).toEqual([]);
    expect(rankFoods([{ ...foods[0], calories: 0 }], target, eaten, [])).toEqual([]);
  });
});
describe('Input boundaries', () => {
  it('rejects impossible dates and supports leap days', () => {
    expect(dateSchema.safeParse('2025-02-29').success).toBe(false);
    expect(dateSchema.safeParse('2024-02-29').success).toBe(true);
    expect(dateSchema.safeParse('2026-13-01').success).toBe(false);
    expect(shiftDate('2024-03-01', -1)).toBe('2024-02-29');
  });
  it('rejects underage profiles and forged owner IDs', () => {
    expect(profileSchema.safeParse({ ...profile, age: 17 }).success).toBe(false);
    expect(profileSchema.safeParse({ ...profile, userId: 'foreign' }).success).toBe(false);
  });
  it('rejects invalid timezone, NaN and negative portions', () => {
    expect(profileSchema.safeParse({ ...profile, timezone: 'Invalid/Zone' }).success).toBe(false);
    expect(profileSchema.safeParse({ ...profile, weight: NaN }).success).toBe(false);
    expect(
      entrySchema.safeParse({
        foodId: '00000000-0000-4000-8000-000000000001',
        date: '2026-12-21',
        meal: 'LUNCH',
        grams: -1,
      }).success,
    ).toBe(false);
  });
  it('validates composition of food', () => {
    expect(
      foodSchema.safeParse({
        name: 'Тест',
        category: 'Інше',
        calories: 700,
        protein: 60,
        fat: 60,
        carbs: 0,
        serving: 100,
      }).success,
    ).toBe(false);
  });
});
