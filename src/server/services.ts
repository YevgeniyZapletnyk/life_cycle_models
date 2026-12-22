import { profiles, foods, diary, weights } from './repositories';
import { HttpError } from './http';
import { calculateTargets, sumEntries, remainingMacros } from '@/domain/nutrition';
import { rankFoods } from '@/domain/recommendations';
import type { ProfileInput, EntryInput } from '@/lib/validation';
import { shiftDate } from '@/lib/utils';
export async function requireProfile(userId: string) {
  const profile = await profiles.find(userId);
  if (!profile) throw new HttpError(409, 'Спочатку заповніть профіль.');
  return profile;
}
export async function daySummary(userId: string, date: string) {
  const profile = await requireProfile(userId);
  const entries = await diary.list(userId, date);
  const targets = calculateTargets(profile as ProfileInput),
    totals = sumEntries(entries);
  return { entries, targets, totals, remaining: remainingMacros(targets, totals) };
}
export async function addEntry(userId: string, input: EntryInput) {
  await requireProfile(userId);
  const food = await foods.find(userId, input.foodId);
  if (!food) throw new HttpError(404, 'Продукт не знайдено.');
  return diary.create(userId, input, food);
}
export async function recommend(userId: string, date: string) {
  const profile = await requireProfile(userId);
  const [summary, candidates] = await Promise.all([
    daySummary(userId, date),
    foods.candidates(userId),
  ]);
  return {
    ...summary,
    recommendations: rankFoods(candidates, summary.targets, summary.totals, profile.exclusions),
  };
}
export async function statistics(userId: string, end: string, days: number) {
  const profile = await requireProfile(userId),
    start = shiftDate(end, 1 - days);
  const [entries, weightHistory] = await Promise.all([
    diary.list(userId, start, end),
    weights.list(userId, start, end),
  ]);
  const targets = calculateTargets(profile as ProfileInput);
  const daily = Array.from({ length: days }, (_, i) => {
    const date = shiftDate(start, i),
      records = entries.filter((e) => e.date.toISOString().slice(0, 10) === date);
    return { date, ...sumEntries(records), hasEntries: records.length > 0 };
  });
  const logged = daily.filter((d) => d.hasEntries);
  return {
    daily,
    weights: weightHistory,
    targets,
    loggedDays: logged.length,
    averageCalories: logged.length
      ? Math.round(logged.reduce((s, d) => s + d.calories, 0) / logged.length)
      : 0,
  };
}
