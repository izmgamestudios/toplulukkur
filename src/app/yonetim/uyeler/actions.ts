// src/app/yonetim/uyeler/actions.ts
'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import type { FormState } from '@/lib/domain';
import { createSupabaseServerClient } from '@/lib/supabase/server';

// Authorization lives in the RPCs (require_platform_admin); these actions only validate input.
async function client() {
  const user = await getCurrentUser();
  if (!user) redirect('/giris?next=/yonetim/uyeler');
  return createSupabaseServerClient();
}

const ERRORS: Record<string, string> = {
  username_invalid: 'Kullanıcı adı 3-30 karakter olmalı; küçük harf, rakam, nokta ve alt çizgi.',
  username_taken: 'Bu kullanıcı adı başka bir üyede.',
  display_name_invalid: 'Ad 2-80 karakter olmalı.',
  member_not_found: 'Üye bulunamadı.',
  cannot_suspend_self: 'Kendi hesabını askıya alamazsın.',
  cannot_suspend_admin: 'Admin hesabı askıya alınamaz; önce admin yetkisini kaldır.',
  cannot_demote_self: 'Kendi admin yetkini kaldıramazsın.',
  member_suspended: 'Askıdaki bir üyeye admin yetkisi verilemez.',
  owner_role_locked: 'Kurucunun rolü değiştirilemez.',
  owner_not_assignable: 'Kurucu rolü buradan atanamaz.',
  membership_not_found: 'Üyelik bulunamadı.',
  not_authorized: 'Bu işlem için yetkin yok.',
};

function fail(scope: string, error: { code?: string; message: string }): FormState {
  const key = Object.keys(ERRORS).find((k) => error.message.includes(k));
  if (!key) console.error(`[${scope}]`, error.code, error.message);
  return { status: 'error', message: key ? ERRORS[key] : 'İşlem tamamlanamadı. Tekrar dene.' };
}

const updateSchema = z.object({
  userId: z.uuid(),
  displayName: z.string().trim().max(80),
  username: z.string().trim().toLowerCase().max(30),
});

export async function updateMember(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = updateSchema.safeParse({
    userId: formData.get('userId'),
    displayName: formData.get('displayName') ?? '',
    username: formData.get('username') ?? '',
  });
  if (!parsed.success) return { status: 'error', message: 'Bilgileri kontrol et.' };
  const supabase = await client();
  const { error } = await supabase.rpc('admin_update_member', {
    p_user: parsed.data.userId,
    p_display_name: parsed.data.displayName || null,
    p_username: parsed.data.username || null,
  });
  if (error) return fail('updateMember', error);
  refresh();
  return { status: 'success', message: 'Üye bilgileri güncellendi.' };
}

const suspendSchema = z.object({
  userId: z.uuid(),
  suspended: z.enum(['true', 'false']),
  reason: z.string().trim().max(300),
});

export async function setMemberSuspended(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = suspendSchema.safeParse({
    userId: formData.get('userId'),
    suspended: formData.get('suspended'),
    reason: formData.get('reason') ?? '',
  });
  if (!parsed.success) return { status: 'error', message: 'Bilgileri kontrol et.' };
  const suspended = parsed.data.suspended === 'true';
  const supabase = await client();
  const { error } = await supabase.rpc('admin_set_member_suspended', {
    p_user: parsed.data.userId,
    p_suspended: suspended,
    p_reason: parsed.data.reason || null,
  });
  if (error) return fail('setMemberSuspended', error);
  refresh();
  return { status: 'success', message: suspended ? 'Hesap askıya alındı.' : 'Askı kaldırıldı.' };
}

const adminSchema = z.object({ userId: z.uuid(), isAdmin: z.enum(['true', 'false']) });

export async function setPlatformAdmin(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = adminSchema.safeParse({ userId: formData.get('userId'), isAdmin: formData.get('isAdmin') });
  if (!parsed.success) return { status: 'error', message: 'Bilgileri kontrol et.' };
  const isAdmin = parsed.data.isAdmin === 'true';
  const supabase = await client();
  const { error } = await supabase.rpc('admin_set_platform_admin', {
    p_user: parsed.data.userId,
    p_is_admin: isAdmin,
  });
  if (error) return fail('setPlatformAdmin', error);
  refresh();
  return { status: 'success', message: isAdmin ? 'Platform admini yapıldı.' : 'Admin yetkisi kaldırıldı.' };
}

const roleSchema = z.object({
  userId: z.uuid(),
  communityId: z.uuid(),
  role: z.enum(['admin', 'moderator', 'member']),
});

export async function setCommunityRole(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = roleSchema.safeParse({
    userId: formData.get('userId'),
    communityId: formData.get('communityId'),
    role: formData.get('role'),
  });
  if (!parsed.success) return { status: 'error', message: 'Bilgileri kontrol et.' };
  const supabase = await client();
  const { error } = await supabase.rpc('admin_set_community_role', {
    p_community: parsed.data.communityId,
    p_user: parsed.data.userId,
    p_role: parsed.data.role,
  });
  if (error) return fail('setCommunityRole', error);
  refresh();
  return { status: 'success', message: 'Topluluk rolü güncellendi.' };
}
