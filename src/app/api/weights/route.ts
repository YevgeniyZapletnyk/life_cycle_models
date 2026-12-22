import { handle, body, HttpError } from '@/server/http';
import { weights } from '@/server/repositories';
import { requireProfile } from '@/server/services';
import { weightSchema } from '@/lib/validation';
import { today } from '@/lib/utils';
export async function POST(req: Request) {
  return handle(req, async (id) => {
    const profile = await requireProfile(id),
      input = weightSchema.parse(await body(req));
    if (input.date > today(profile.timezone))
      throw new HttpError(400, 'Вага не може бути записана на майбутню дату.');
    return weights.save(id, input.date, input.weight);
  });
}
