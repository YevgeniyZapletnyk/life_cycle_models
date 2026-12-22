import { type Macros, portion, remainingMacros } from './nutrition';
export type Candidate = Macros & {
  id: string;
  name: string;
  category: string;
  tags: string[];
  serving: number;
};
export function rankFoods(foods: Candidate[], target: Macros, eaten: Macros, exclusions: string[]) {
  const remaining = remainingMacros(target, eaten);
  if (remaining.calories < 50) return [];
  return foods
    .filter((f) => f.calories > 0 && !f.tags.some((t) => exclusions.includes(t)))
    .flatMap((food) => {
      const grams =
        Math.floor(Math.min(food.serving, (remaining.calories / food.calories) * 100) / 5) * 5;
      if (grams < 20) return [];
      const macros = portion(food, grams);
      const keys = ['protein', 'fat', 'carbs'] as const;
      const coverage =
        keys.reduce(
          (s, k) => s + (remaining[k] > 1 ? Math.min(macros[k] / remaining[k], 1) : 0),
          0,
        ) / 3;
      const excess = keys.reduce(
        (s, k) => s + Math.max(0, macros[k] - remaining[k]) / Math.max(target[k], 1),
        0,
      );
      const score = Math.round(
        Math.max(
          0,
          Math.min(
            100,
            55 + 40 * coverage + (5 * macros.calories) / remaining.calories - 80 * excess,
          ),
        ),
      );
      const focus = [...keys].sort(
        (a, b) => remaining[b] / target[b] - remaining[a] / target[a],
      )[0];
      return [
        {
          food,
          grams,
          macros,
          score,
          focus,
          explanation: {
            base: 55,
            coveragePoints: Math.round(40 * coverage * 10) / 10,
            energyPoints: Math.round(((5 * macros.calories) / remaining.calories) * 10) / 10,
            excessPenalty: Math.round(80 * excess * 10) / 10,
          },
        },
      ];
    })
    .sort((a, b) => b.score - a.score || a.food.name.localeCompare(b.food.name))
    .slice(0, 12);
}
