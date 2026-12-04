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

function parsePublicEnv() {
  return publicEnvSchema.safeParse({
    supabaseUrl: readEnv('NEXT_PUBLIC_SUPABASE_URL'),
    supabaseKey: readEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY') ?? readEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
    siteUrl: readEnv('NEXT_PUBLIC_SITE_URL') ?? 'http://localhost:3000',
  });
}

let warned = false;

/**
 * True only when Supabase env is present AND valid. A half-filled or placeholder value (e.g. "…")
 * must degrade to the "setup pending" mode instead of crashing every request and failing the healthcheck.
 */
export function hasSupabaseEnv(): boolean {
  if (cached) return true;
  const parsed = parsePublicEnv();
  if (!parsed.success && !warned && supabaseEnvStatus() === 'invalid') {
    warned = true;
    console.warn(`[env] Supabase env is set but invalid; running in setup mode.\n${z.prettifyError(parsed.error)}`);
  }
  return parsed.success;
}

/** For /api/health: never exposes values, only whether they are missing, invalid or usable. */
export function supabaseEnvStatus(): 'configured' | 'invalid' | 'missing' {
  const anySet =
    readEnv('NEXT_PUBLIC_SUPABASE_URL') ?? readEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY') ?? readEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY');
  if (!anySet) return 'missing';
  return parsePublicEnv().success ? 'configured' : 'invalid';
}

/**
 * Lazily validated public env. Read at request time (not module load) so `next build`
 * can prerender static pages without Supabase credentials.
 * Accepts the new publishable key or the legacy anon key.
 */
export function getPublicEnv(): PublicEnv {
  if (cached) return cached;

  const parsed = parsePublicEnv();

  if (!parsed.success) {
    throw new Error(
      `Missing or invalid env vars. Copy .env.example to .env.local and fill it in.\n${z.prettifyError(parsed.error)}`,
    );
  }

  cached = parsed.data;
  return cached;
}

/**
 * Server-only secret that lets the app resolve a username to its sign-in e-mail
 * (see resolve_login_email in the accounts migration). Optional: without it, members sign in with
 * their e-mail address only. Never expose through NEXT_PUBLIC_*.
 */
export function getLoginLookupSecret(): string | null {
  const value = readEnv('LOGIN_LOOKUP_SECRET');
  return value && value.length >= 24 ? value : null;
}
