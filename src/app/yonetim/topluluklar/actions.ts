// src/app/yonetim/topluluklar/actions.ts
'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { slugSchema, type FormState } from '@/lib/domain';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const toggleSchema = z.object({ communityId: z.uuid(), value: z.enum(['true', 'false']) });

async function adminClient(next: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/giris?next=${encodeURIComponent(next)}`);
  return createSupabaseServerClient();
}

/** Hide or publish a community. Authorization: admin_set_community_visibility() (is_platform_admin). */
export async function setCommunityVisibility(formData: FormData): Promise<void> {
  const parsed = toggleSchema.safeParse({ communityId: formData.get('communityId'), value: formData.get('value') });
  if (!parsed.success) return;
  const supabase = await adminClient('/yonetim/topluluklar');
  const { error } = await supabase.rpc('admin_set_community_visibility', {
    p_community: parsed.data.communityId,
    p_public: parsed.data.value === 'true',
  });
  if (error) console.error('[setCommunityVisibility]', error.code, error.message);
  refresh();
}

/** Orange verified badge. Authorization: admin_set_community_verified(). */
export async function setCommunityVerified(formData: FormData): Promise<void> {
  const parsed = toggleSchema.safeParse({ communityId: formData.get('communityId'), value: formData.get('value') });
  if (!parsed.success) return;
  const supabase = await adminClient('/yonetim/topluluklar');
  const { error } = await supabase.rpc('admin_set_community_verified', {
    p_community: parsed.data.communityId,
    p_verified: parsed.data.value === 'true',
  });
  if (error) console.error('[setCommunityVerified]', error.code, error.message);
  refresh();
}

const approvalSchema = z.object({
  communityId: z.uuid(),
  status: z.enum(['approved', 'rejected', 'pending']),
  reason: z.string().trim().max(500),
});

/** Approve / reject a member-created community. Authorization: admin_set_community_approval(). */
export async function setCommunityApproval(formData: FormData): Promise<void> {
  const parsed = approvalSchema.safeParse({
    communityId: formData.get('communityId'),
    status: formData.get('status'),
    reason: formData.get('reason') ?? '',
  });
  if (!parsed.success) return;
  const supabase = await adminClient('/yonetim/topluluklar');
  const { error } = await supabase.rpc('admin_set_community_approval', {
    p_community: parsed.data.communityId,
    p_status: parsed.data.status,
    p_reason: parsed.data.reason || null,
  });
  if (error) console.error('[setCommunityApproval]', error.code, error.message);
  refresh();
}

const listingSchema = z.object({
  name: z.string().trim().min(3, 'Ad en az 3 karakter olmalı.').max(80),
  slug: slugSchema,
  description: z.string().trim().max(500),
});

/** Adds an existing official community (association, foundation, platform) as a verified listing. */
export async function createListing(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = listingSchema.safeParse({
    name: formData.get('name'),
    slug: formData.get('slug'),
    description: formData.get('description') ?? '',
  });
  if (!parsed.success) return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Formu kontrol et.' };

  const supabase = await adminClient('/yonetim/topluluklar');
  const { data, error } = await supabase.rpc('admin_create_listing', {
    p_name: parsed.data.name,
    p_slug: parsed.data.slug,
    p_description: parsed.data.description || null,
  });
  if (error) {
    if (error.code === '23505') return { status: 'error', message: 'Bu adres alınmış.' };
    console.error('[createListing]', error.code, error.message);
    return { status: 'error', message: 'Kayıt oluşturulamadı.' };
  }
  redirect(`/panel/${data.slug}/linkler`);
}
