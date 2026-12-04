// src/lib/env.ts
import { z } from 'zod';

const publicEnvSchema = z.object({
  supabaseUrl: z.url(),
  supabaseKey: z.string().min(20),
  siteUrl: z.url(),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

let cached: PublicEnv | null = null;

/**
 * Dynamic lookup on purpose: `process.env.NEXT_PUBLIC_X` written literally is inlined at build time,
 * which would freeze an empty value into the Docker image. Reading by variable name keeps these
 * server-side values runtime-configurable (Coolify env, no rebuild needed).
 */
function readEnv(name: string): string | undefined {
  const value = process.env[name];
  return value && value.trim() !== '' ? value.trim() : undefined;
}

/** True when Supabase is configured; lets the proxy and pages degrade gracefully before setup. */
export function hasSupabaseEnv(): boolean {
  return Boolean(readEnv('NEXT_PUBLIC_SUPABASE_URL') && (readEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY') ?? readEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY')));
}

/**
 * Lazily validated public env. Read at request time (not module load) so `next build`
 * can prerender static pages without Supabase credentials.
 * Accepts the new publishable key or the legacy anon key.
 */
export function getPublicEnv(): PublicEnv {
  if (cached) return cached;

  const parsed = publicEnvSchema.safeParse({
    supabaseUrl: readEnv('NEXT_PUBLIC_SUPABASE_URL'),
    supabaseKey: readEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY') ?? readEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
    siteUrl: readEnv('NEXT_PUBLIC_SITE_URL') ?? 'http://localhost:3000',
  });

  if (!parsed.success) {
    throw new Error(
      `Missing or invalid env vars. Copy .env.example to .env.local and fill it in.\n${z.prettifyError(parsed.error)}`,
    );
  }

  cached = parsed.data;
  return cached;
}
