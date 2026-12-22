import { db } from '@/lib/db';
import type { Prisma } from '@prisma/client';
import type { EntryInput, FoodInput, ProfileInput, foodQuerySchema } from '@/lib/validation';
import type { z } from 'zod';
import { today } from '@/lib/utils';
import { normalizeSearch } from '@/lib/search';
export class ProfileRepository {
  find(userId: string) {
    return db.profile.findUnique({ where: { id: userId } });
  }
  save(userId: string, data: ProfileInput) {
    return db.$transaction(async (tx) => {
      const p = await tx.profile.upsert({
        where: { id: userId },
        create: { id: userId, ...data },
        update: data,
      });
      const date = new Date(today(data.timezone));
      await tx.weightEntry.upsert({
        where: { userId_date: { userId, date } },
        create: { userId, date, weight: data.weight },
        update: { weight: data.weight },
      });
      return p;
    });
  }
}
export class FoodRepository {
  visible(userId: string): Prisma.FoodWhereInput {
    return { archived: false, OR: [{ ownerId: null }, { ownerId: userId }] };
  }
  async list(userId: string, query: z.infer<typeof foodQuerySchema>) {
    const where: Prisma.FoodWhereInput = {
      ...this.visible(userId),
      searchName: { contains: normalizeSearch(query.search) },
      category: query.category,
      calories: { lte: query.maxCalories },
      protein: { gte: query.minProtein },
      fat: { lte: query.maxFat },
      carbs: { lte: query.maxCarbs },
    };
    const [items, total] = await db.$transaction([
      db.food.findMany({
        where,
        orderBy: [{ [query.sort]: query.order }, { id: 'asc' }],
        skip: (query.page - 1) * 16,
        take: 16,
      }),
      db.food.count({ where }),
    ]);
    return { items, total, page: query.page, pages: Math.ceil(total / 16) };
  }
  find(userId: string, id: string) {
    return db.food.findFirst({ where: { id, ...this.visible(userId) } });
  }
  candidates(userId: string) {
    return db.food.findMany({ where: this.visible(userId), orderBy: { name: 'asc' } });
  }
  create(userId: string, data: FoodInput) {
    return db.food.create({ data: { ...data, searchName: normalizeSearch(data.name), ownerId: userId } });
  }
  update(userId: string, id: string, data: FoodInput) {
    return db.food.updateMany({ where: { id, ownerId: userId, archived: false }, data: { ...data, searchName: normalizeSearch(data.name) } });
  }
  archive(userId: string, id: string) {
    return db.food.updateMany({
      where: { id, ownerId: userId, archived: false },
      data: { archived: true },
    });
  }
}
export class DiaryRepository {
  list(userId: string, date: string, end = date) {
    return db.diaryEntry.findMany({
      where: { userId, date: { gte: new Date(date), lte: new Date(end) } },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    });
  }
  create(
    userId: string,
    input: EntryInput,
    food: { name: string; calories: number; protein: number; fat: number; carbs: number },
  ) {
    return db.diaryEntry.create({
      data: {
        userId,
        ...input,
        date: new Date(input.date),
        name: food.name,
        calories: food.calories,
        protein: food.protein,
        fat: food.fat,
        carbs: food.carbs,
      },
    });
  }
  update(userId: string, id: string, data: { grams: number; meal: EntryInput['meal'] }) {
    return db.diaryEntry.updateMany({ where: { id, userId }, data });
  }
  delete(userId: string, id: string) {
    return db.diaryEntry.deleteMany({ where: { id, userId } });
  }
}
export class WeightRepository {
  list(userId: string, from: string, to: string) {
    return db.weightEntry.findMany({
      where: { userId, date: { gte: new Date(from), lte: new Date(to) } },
      orderBy: { date: 'asc' },
    });
  }
  save(userId: string, date: string, weight: number) {
    return db.$transaction(async (tx) => {
      const result = await tx.weightEntry.upsert({
        where: { userId_date: { userId, date: new Date(date) } },
        create: { userId, date: new Date(date), weight },
        update: { weight },
      });
      const latest = await tx.weightEntry.findFirst({
        where: { userId },
        orderBy: { date: 'desc' },
      });
      if (latest)
        await tx.profile.update({ where: { id: userId }, data: { weight: latest.weight } });
      return result;
    });
  }
}
export const profiles = new ProfileRepository();
export const foods = new FoodRepository();
export const diary = new DiaryRepository();
export const weights = new WeightRepository();
