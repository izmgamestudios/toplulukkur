// src/app/panel/[slug]/community-context.ts
import 'server-only';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import type { MemberRole } from '@/lib/database.types';
import { STAFF_ROLES } from '@/lib/domain';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export type CommunityContext = Awaited<ReturnType<typeof getCommunityContext>>;

/**
 * Shared loader for every /panel/[slug] tab: verifies the session, resolves the community
 * through RLS and returns the caller's role. 404s for non-members (no existence leak).
 * Platform admins can open every community panel; RLS still decides what they can read or change
 * (e.g. contacts stay private to the community's own team).
 */
export async function getCommunityContext(slug: string, subPath = '') {
  const user = await requireUser(`/panel/${slug}${subPath}`);
  const supabase = await createSupabaseServerClient();

  const { data: community } = await supabase
    .from('communities')
    .select('id, slug, name, description, is_public, cover_url, about, size_tier, waiver_text, consent_text, verified, is_official, approval_status, rejection_reason, country_code, city, lat, lng')
    .eq('slug', slug)
    .maybeSingle();

  if (!community) notFound();

  const [{ data: membership }, { data: isPlatformAdmin }] = await Promise.all([
    supabase.from('community_members').select('role').eq('community_id', community.id).eq('user_id', user.id).maybeSingle(),
    supabase.rpc('is_platform_admin'),
  ]);

  if (!membership && !isPlatformAdmin) notFound();

  // Platform admins without a membership act with admin-level UI; RLS enforces the real limits.
  const role: MemberRole = membership?.role ?? 'admin';
  return {
    user,
    supabase,
    community,
    role,
    isPlatformAdmin: Boolean(isPlatformAdmin),
    isMember: Boolean(membership),
    isStaff: STAFF_ROLES.includes(role),
    canDelete: role === 'owner' || role === 'admin',
  };
}
