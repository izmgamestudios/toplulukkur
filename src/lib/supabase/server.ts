// src/lib/supabase/server.ts
import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { io } from 'next/cache';
import { cookies } from 'next/headers';
import type { Database } from '@/lib/database.types';
import { getPublicEnv } from '@/lib/env';

/** Per-request Supabase client bound to the user's auth cookies. Never share across requests. */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  // With Partial Prefetching, cookies() resolves during runtime prerender; supabase-js then reads
  // Date.now() (token expiry) and fetches, which must not run in a prerender. io() excludes what follows.
  await io();
  const { supabaseUrl, supabaseKey } = getPublicEnv();

  return createServerClient<Database>(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // The session is refreshed in src/proxy.ts, so this is safe to ignore.
        }
      },
    },
  });
}
