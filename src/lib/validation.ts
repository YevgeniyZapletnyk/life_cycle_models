import { z } from 'zod';
import { categories, tags } from './constants';
export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Оберіть дату')
  .refine((v) => {
    const d = new Date(`${v}T00:00:00Z`);
    return (
      !isNaN(d.getTime()) &&
      d.toISOString().slice(0, 10) === v &&
      v >= '2000-01-01' &&
      v <= '2100-12-31'
    );
  }, 'Некоректна дата');
const number = (min: number, max: number) =>
  z.number().finite().min(min, `Мінімум ${min}`).max(max, `Максимум ${max}`);
export const profileSchema = z
  .object({
    name: z.string().trim().min(2, 'Вкажіть ім’я (від 2 символів)').max(80),
    age: number(18, 80).int(),
    sex: z.enum(['FEMALE', 'MALE']),
    height: number(120, 230),
    weight: number(35, 300),
    activity: z.enum(['SEDENTARY', 'LIGHT', 'MODERATE', 'HIGH', 'ATHLETE']),
    goal: z.enum(['LOSE', 'MAINTAIN', 'GAIN']),
    exclusions: z.array(z.enum(tags)).max(tags.length).default([]),
    timezone: z
      .string()
      .max(80)
      .refine((v) => {
        try {
          new Intl.DateTimeFormat('en', { timeZone: v });
          return true;
        } catch {
          return false;
        }
      }, 'Некоректний часовий пояс')
      .default('Europe/Kyiv'),
  })
  .strict();
export const foodSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    category: z.enum(categories),
    calories: number(0, 900),
    protein: number(0, 100),
    fat: number(0, 100),
    carbs: number(0, 100),
    serving: number(10, 1000),
    tags: z.array(z.enum(tags)).max(tags.length).default([]),
  })
  .strict()
  .refine((v) => v.protein + v.fat + v.carbs <= 100.5, 'Сума БЖУ не може перевищувати 100 г');
export const entrySchema = z
  .object({
    foodId: z.uuid(),
    date: dateSchema,
    meal: z.enum(['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK']),
    grams: number(1, 3000),
  })
  .strict();
export const entryUpdateSchema = entrySchema.pick({ grams: true, meal: true });
export const weightSchema = z.object({ date: dateSchema, weight: number(35, 300) }).strict();
export const foodQuerySchema = z.object({
  search: z.string().max(120).default(''),
  category: z.enum(categories).optional(),
  sort: z.enum(['name', 'calories', 'protein', 'fat', 'carbs']).default('name'),
  order: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  maxCalories: z.coerce.number().min(0).max(900).optional(),
  minProtein: z.coerce.number().min(0).max(100).optional(),
  maxFat: z.coerce.number().min(0).max(100).optional(),
  maxCarbs: z.coerce.number().min(0).max(100).optional(),
});
export type ProfileInput = z.infer<typeof profileSchema>;
export type FoodInput = z.infer<typeof foodSchema>;
export type EntryInput = z.infer<typeof entrySchema>;
