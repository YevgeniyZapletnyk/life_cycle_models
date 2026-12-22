import { handle } from '@/server/http';
import { recommend } from '@/server/services';
import { dateSchema } from '@/lib/validation';
export async function GET(req: Request) {
  return handle(req, (id) =>
    recommend(id, dateSchema.parse(new URL(req.url).searchParams.get('date'))),
  );
}
