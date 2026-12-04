// src/app/auth/confirm/route.ts
import type { EmailOtpType } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { safeNextPath } from '@/lib/domain';
import { getPublicEnv, hasSupabaseEnv } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const OTP_TYPES: EmailOtpType[] = ['email', 'magiclink', 'signup', 'invite', 'recovery', 'email_change'];

/**
 * Token-hash landing used by our Turkish e-mail templates. Unlike the PKCE code flow it works when
 * the mail is opened in a different browser or device than the one that requested it.
 */
export async function GET(request: NextRequest) {
  if (!hasSupabaseEnv()) return NextResponse.redirect(new URL('/giris', request.nextUrl));
  const { siteUrl } = getPublicEnv();
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get('token_hash');
  const rawType = params.get('type') as EmailOtpType | null;
  const type = rawType && OTP_TYPES.includes(rawType) ? rawType : null;
  const next = safeNextPath(params.get('next'));

  if (tokenHash && type) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, siteUrl));
    console.error('[auth/confirm]', error.code ?? error.name);
  }

  // Default GoTrue templates go through /verify and come back with a PKCE code instead.
  const code = params.get('code');
  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, siteUrl));
    console.error('[auth/confirm:code]', error.code ?? error.name);
  }
  return NextResponse.redirect(new URL('/giris?hata=baglanti', siteUrl));
}
