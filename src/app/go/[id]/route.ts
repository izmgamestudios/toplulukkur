// src/app/go/[id]/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { hasSupabaseEnv } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const idSchema = z.uuid();

/**
 * Tracked outbound redirect. Only links that are approved AND belong to a public community
 * resolve (resolve_link RPC), so this can never be used as an open redirect.
 */
export async function GET(request: NextRequest, { params }: RouteContext<'/go/[id]'>) {
  const { id } = await params;
  const parsed = idSchema.safeParse(id);
  const notFoundUrl = new URL('/linkler?hata=bulunamadi', request.nextUrl.origin);

  if (!parsed.success || !hasSupabaseEnv()) {
    return NextResponse.redirect(notFoundUrl, 303);
  }

  const supabase = await createSupabaseServerClient();
  const { data: target, error } = await supabase.rpc('resolve_link', { p_link: parsed.data });

  if (error || !target) {
    if (error) console.error('[go]', error.code, error.message);
    return NextResponse.redirect(notFoundUrl, 303);
  }

  const response = NextResponse.redirect(target, 302);
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return response;
}
