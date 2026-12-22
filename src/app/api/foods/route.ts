import { handle, body } from '@/server/http';
import { foods } from '@/server/repositories';
import { requireProfile } from '@/server/services';
import { foodSchema, foodQuerySchema } from '@/lib/validation';
export async function GET(req: Request) {
  return handle(req, (id) =>
    foods.list(id, foodQuerySchema.parse(Object.fromEntries(new URL(req.url).searchParams))),
  );
}
export async function POST(req: Request) {
  return handle(req, async (id) => {
    await requireProfile(id);
    return foods.create(id, foodSchema.parse(await body(req)));
  });
}
