// src/app/actions.ts
'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/');
}

const idsSchema = z.array(z.uuid()).max(100);

/** Marks the caller's notifications read (all when no ids). Authorization: mark_notifications_read() uses auth.uid(). */
export async function markNotificationsRead(ids?: string[]): Promise<void> {
  const parsed = ids === undefined ? null : idsSchema.safeParse(ids);
  if (parsed && !parsed.success) return;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('mark_notifications_read', { p_ids: parsed ? parsed.data : null });
  if (error) console.error('[markNotificationsRead]', error.code, error.message);
  refresh();
}

/** Form-friendly variant for "Tümünü okundu say" buttons. */
export async function markAllNotificationsRead(): Promise<void> {
  await markNotificationsRead();
}
