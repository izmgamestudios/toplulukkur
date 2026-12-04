// src/app/yonetim/admin-context.ts
import 'server-only';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import type { LifecycleStage } from '@/lib/database.types';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/** Verifies the session and platform-admin role; non-admins get a 404 (the page's existence is not revealed). */
export async function requireAdmin(nextPath: string) {
  const user = await requireUser(nextPath);
  const supabase = await createSupabaseServerClient();
  const { data: isAdmin } = await supabase.rpc('is_platform_admin');
  if (!isAdmin) notFound();
  return { user, supabase };
}

export type AdminOverview = {
  communities_total: number;
  communities_public: number;
  founders: number;
  member_accounts: number;
  contacts_total: number;
  contacts_7d: number;
  contacts_with_consent: number;
  contacts_by_stage: Partial<Record<LifecycleStage, number>>;
  events_total: number;
  events_30d: number;
  attendance_total: number;
  links_pending: number;
  links_approved: number;
  links_rejected: number;
  clicks_30d: number;
  xp_total: number;
  weekly: { week: string; communities: number; contacts: number }[] | null;
};
