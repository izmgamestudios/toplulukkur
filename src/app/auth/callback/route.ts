// src/app/auth/callback/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import { safeNextPath } from '@/lib/domain';
import { getPublicEnv, hasSupabaseEnv } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/**
 * PKCE landing (code flow). Redirects are built from NEXT_PUBLIC_SITE_URL, never from the request
 * origin: behind Coolify's proxy the container sees itself as http://0.0.0.0:3000.
 */
export async function GET(request: NextRequest) {
  if (!hasSupabaseEnv()) return NextResponse.redirect(new URL('/giris', request.nextUrl));
  const { siteUrl } = getPublicEnv();
  const code = request.nextUrl.searchParams.get('code');
  const next = safeNextPath(request.nextUrl.searchParams.get('next'));

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, siteUrl));
    console.error('[auth/callback]', error.code ?? error.name);
  }
  return NextResponse.redirect(new URL('/giris?hata=baglanti', siteUrl));
}
