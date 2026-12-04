// src/lib/auth.ts
import 'server-only';
import { redirect } from 'next/navigation';
import { hasSupabaseEnv } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export type CurrentUser = {
  id: string;
  email: string | null;
};

/** Data Access Layer: verifies the session against Supabase Auth and returns a narrow user. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  if (!hasSupabaseEnv()) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (error || !claims?.sub) return null;

  return {
    id: claims.sub,
    email: typeof claims.email === 'string' ? claims.email : null,
  };
}

export async function requireUser(nextPath = '/panel'): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/giris?next=${encodeURIComponent(nextPath)}`);
  }
  return user;
}
