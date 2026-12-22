import { handle, body } from '@/server/http';
import { profiles } from '@/server/repositories';
import { profileSchema, type ProfileInput } from '@/lib/validation';
import { calculateTargets } from '@/domain/nutrition';
export async function GET(req: Request) {
  return handle(req, async (id) => {
    const profile = await profiles.find(id);
    return { profile, targets: profile ? calculateTargets(profile as ProfileInput) : null };
  });
}
export async function PUT(req: Request) {
  return handle(req, async (id) => {
    const input = profileSchema.parse(await body(req));
    const profile = await profiles.save(id, input);
    return { profile, targets: calculateTargets(input) };
  });
}
