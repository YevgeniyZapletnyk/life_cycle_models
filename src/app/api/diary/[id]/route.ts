import { z } from 'zod';
import { handle, body, HttpError } from '@/server/http';
import { diary } from '@/server/repositories';
import { entryUpdateSchema } from '@/lib/validation';
type Context = { params: Promise<{ id: string }> };
export async function PATCH(req: Request, ctx: Context) {
  return handle(req, async (user) => {
    const result = await diary.update(
      user,
      z.uuid().parse((await ctx.params).id),
      entryUpdateSchema.parse(await body(req)),
    );
    if (!result.count) throw new HttpError(404, 'Запис не знайдено.');
    return { success: true };
  });
}
export async function DELETE(req: Request, ctx: Context) {
  return handle(req, async (user) => {
    const result = await diary.delete(user, z.uuid().parse((await ctx.params).id));
    if (!result.count) throw new HttpError(404, 'Запис не знайдено.');
    return { success: true };
  });
}
