import { z } from 'zod';
import { handle } from '@/server/http';
import { statistics } from '@/server/services';
import { dateSchema } from '@/lib/validation';
export async function GET(req: Request) {
  return handle(req, (id) => {
    const q = new URL(req.url).searchParams;
    return statistics(
      id,
      dateSchema.parse(q.get('end')),
      z.coerce
        .number()
        .int()
        .min(7)
        .max(90)
        .parse(q.get('days') ?? 7),
    );
  });
}
