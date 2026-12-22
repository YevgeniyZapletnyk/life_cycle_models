import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
export async function GET(req: Request) {
  const url = new URL(req.url),
    code = url.searchParams.get('code');
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error)
      return NextResponse.redirect(
        new URL(
          url.searchParams.get('next') === '/reset-password' ? '/reset-password' : '/dashboard',
          url.origin,
        ),
      );
  }
  return NextResponse.redirect(new URL('/login?error=callback', url.origin));
}
