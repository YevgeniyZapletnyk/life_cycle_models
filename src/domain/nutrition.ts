import type { ProfileInput } from '@/lib/validation';
import { round } from '@/lib/utils';
export type Macros = { calories: number; protein: number; fat: number; carbs: number };
export interface CalorieStrategy {
  calculate(tdee: number): number;
}
export class WeightLossStrategy implements CalorieStrategy {
  calculate(tdee: number) {
    return tdee * 0.85;
  }
}
export class MaintenanceStrategy implements CalorieStrategy {
  calculate(tdee: number) {
    return tdee;
  }
}
export class WeightGainStrategy implements CalorieStrategy {
  calculate(tdee: number) {
    return tdee * 1.1;
  }
}
const strategies: Record<ProfileInput['goal'], CalorieStrategy> = {
  LOSE: new WeightLossStrategy(),
  MAINTAIN: new MaintenanceStrategy(),
  GAIN: new WeightGainStrategy(),
};
const factors = { SEDENTARY: 1.2, LIGHT: 1.375, MODERATE: 1.55, HIGH: 1.725, ATHLETE: 1.9 };
export function calculateTargets(profile: ProfileInput): Macros {
  const bmr =
    10 * profile.weight +
    6.25 * profile.height -
    5 * profile.age +
    (profile.sex === 'MALE' ? 5 : -161);
  const calories = Math.round(strategies[profile.goal].calculate(bmr * factors[profile.activity]));
  return {
    calories,
    protein: round((calories * 0.25) / 4),
    fat: round((calories * 0.3) / 9),
    carbs: round((calories * 0.45) / 4),
  };
}
export const emptyMacros = (): Macros => ({ calories: 0, protein: 0, fat: 0, carbs: 0 });
export function portion(food: Macros, grams: number): Macros {
  return {
    calories: (food.calories * grams) / 100,
    protein: (food.protein * grams) / 100,
    fat: (food.fat * grams) / 100,
    carbs: (food.carbs * grams) / 100,
  };
}
export function sumEntries(entries: Array<Macros & { grams: number }>): Macros {
  return entries.reduce((sum, entry) => {
    const p = portion(entry, entry.grams);
    return {
      calories: sum.calories + p.calories,
      protein: sum.protein + p.protein,
      fat: sum.fat + p.fat,
      carbs: sum.carbs + p.carbs,
    };
  }, emptyMacros());
}
export function remainingMacros(target: Macros, eaten: Macros): Macros {
  return {
    calories: Math.max(0, target.calories - eaten.calories),
    protein: Math.max(0, target.protein - eaten.protein),
    fat: Math.max(0, target.fat - eaten.fat),
    carbs: Math.max(0, target.carbs - eaten.carbs),
  };
}
