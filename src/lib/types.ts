import type { ProfileInput, FoodInput, EntryInput } from './validation';
import type { Macros } from '@/domain/nutrition';
import type { rankFoods } from '@/domain/recommendations';
export type ProfileData = {
  profile: (ProfileInput & { id: string }) | null;
  targets: Macros | null;
};
export type Food = FoodInput & { id: string; ownerId: string | null };
export type Entry = Macros & EntryInput & { id: string; name: string };
export type DayData = { entries: Entry[]; targets: Macros; totals: Macros; remaining: Macros };
export type FoodPage = { items: Food[]; total: number; page: number; pages: number };
export type RecommendationsData = DayData & { recommendations: ReturnType<typeof rankFoods> };
export type StatisticsData = {
  daily: (Macros & { date: string; hasEntries: boolean })[];
  weights: { date: string; weight: number }[];
  targets: Macros;
  loggedDays: number;
  averageCalories: number;
};
