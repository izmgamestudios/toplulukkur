// src/app/auth/callback/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import { safeNextPath } from '@/lib/domain';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/** Magic-link landing: exchanges the PKCE code for a session cookie, then redirects in-app. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  const next = safeNextPath(searchParams.get('next'));

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(next, origin));
    }
  }

  return NextResponse.redirect(new URL('/giris?hata=baglanti', origin));
}
