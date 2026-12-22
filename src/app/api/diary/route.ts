import { handle, body } from '@/server/http';
import { daySummary, addEntry } from '@/server/services';
import { dateSchema, entrySchema } from '@/lib/validation';
export async function GET(req: Request) {
  return handle(req, (id) =>
    daySummary(id, dateSchema.parse(new URL(req.url).searchParams.get('date'))),
  );
}
export async function POST(req: Request) {
  return handle(req, async (id) => addEntry(id, entrySchema.parse(await body(req))));
}
