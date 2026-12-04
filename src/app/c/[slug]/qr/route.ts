// src/app/c/[slug]/qr/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import { SLUG_PATTERN } from '@/lib/domain';
import { joinUrl, qrPng, qrSvg } from '@/lib/qr';
import { hasSupabaseEnv } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const ALLOWED_SIZES = new Set([256, 512, 1024, 2048]);

/**
 * QR code for a public community's join page (/c/[slug]?kaynak=qr).
 *   ?format=png|svg   (default png)
 *   ?size=256|512|1024|2048   (png only, default 1024)
 *   ?indir=1          download as attachment
 */
export async function GET(request: NextRequest, { params }: RouteContext<'/c/[slug]/qr'>) {
  const { slug } = await params;
  if (!SLUG_PATTERN.test(slug) || !hasSupabaseEnv()) {
    return new NextResponse('Not found', { status: 404 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: community } = await supabase
    .from('communities')
    .select('slug')
    .eq('slug', slug)
    .eq('is_public', true)
    .maybeSingle();

  if (!community) {
    return new NextResponse('Not found', { status: 404 });
  }

  const { searchParams } = request.nextUrl;
  const format = searchParams.get('format') === 'svg' ? 'svg' : 'png';
  const requestedSize = Number(searchParams.get('size') ?? 1024);
  const size = ALLOWED_SIZES.has(requestedSize) ? requestedSize : 1024;
  const download = searchParams.get('indir') === '1';
  const target = joinUrl(community.slug, 'qr');

  const headers = new Headers({
    'Cache-Control': 'public, max-age=3600',
    'X-Content-Type-Options': 'nosniff',
  });
  if (download) {
    headers.set('Content-Disposition', `attachment; filename="toplulukkur-${community.slug}-qr.${format}"`);
  }

  if (format === 'svg') {
    headers.set('Content-Type', 'image/svg+xml; charset=utf-8');
    return new NextResponse(await qrSvg(target), { headers });
  }

  headers.set('Content-Type', 'image/png');
  const png = await qrPng(target, size);
  return new NextResponse(new Uint8Array(png), { headers });
}
