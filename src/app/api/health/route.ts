// src/app/api/health/route.ts
import { connection } from 'next/server';
import { hasSupabaseEnv } from '@/lib/env';

/** Liveness for Docker/Coolify. Reports whether Supabase is configured, never its values. */
export async function GET() {
  await connection();
  return Response.json(
    { status: 'ok', supabase: hasSupabaseEnv() ? 'configured' : 'missing' },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
