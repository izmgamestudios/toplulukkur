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
 * Lazily validated public env. Read at request time (not module load) so `next build`
 * can prerender static pages without Supabase credentials.
 * Accepts the new publishable key or the legacy anon key.
 */
export function getPublicEnv(): PublicEnv {
  if (cached) return cached;

  const parsed = publicEnvSchema.safeParse({
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabaseKey:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
  });

  if (!parsed.success) {
    throw new Error(
      `Missing or invalid env vars. Copy .env.example to .env.local and fill it in.\n${z.prettifyError(parsed.error)}`,
    );
  }

  cached = parsed.data;
  return cached;
}
