import { z } from 'zod';
import { handle, body, HttpError } from '@/server/http';
import { foods } from '@/server/repositories';
import { foodSchema } from '@/lib/validation';
type Context = { params: Promise<{ id: string }> };
export async function PUT(req: Request, ctx: Context) {
  return handle(req, async (user) => {
    const id = z.uuid().parse((await ctx.params).id);
    const result = await foods.update(user, id, foodSchema.parse(await body(req)));
    if (!result.count) throw new HttpError(404, 'Власний продукт не знайдено.');
    return { success: true };
  });
}
export async function DELETE(req: Request, ctx: Context) {
  return handle(req, async (user) => {
    const id = z.uuid().parse((await ctx.params).id);
    const result = await foods.archive(user, id);
    if (!result.count) throw new HttpError(404, 'Власний продукт не знайдено.');
    return { success: true };
  });
}
