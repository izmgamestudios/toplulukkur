// src/app/yonetim/akis/actions.ts
'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import type { FormState } from '@/lib/domain';
import { createSupabaseServerClient } from '@/lib/supabase/server';

// Authorization: RLS policies on public.platform_posts (is_platform_admin).
async function client() {
  const user = await getCurrentUser();
  if (!user) redirect('/giris?next=/yonetim/akis');
  return createSupabaseServerClient();
}

const httpsUrl = z.url().refine((v) => v.startsWith('https://'), 'https');
const postSchema = z.object({
  title: z.string().trim().min(2).max(120),
  body: z.string().trim().max(2000),
  imageUrl: z.union([z.literal(''), httpsUrl]),
  // Site-internal path ("/sss") or a full https address.
  linkUrl: z.union([z.literal(''), z.string().regex(/^\/[^/\\]/), httpsUrl]),
  pinned: z.boolean(),
});

export async function createPlatformPost(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = postSchema.safeParse({
    title: formData.get('title'),
    body: formData.get('body') ?? '',
    imageUrl: formData.get('imageUrl') ?? '',
    linkUrl: String(formData.get('linkUrl') ?? '').trim(),
    pinned: formData.get('pinned') === 'on',
  });
  if (!parsed.success) {
    const field = String(parsed.error.issues[0]?.path[0]);
    const messages: Record<string, string> = {
      title: 'Başlık 2-120 karakter olmalı.',
      body: 'Metin en fazla 2000 karakter olabilir.',
      imageUrl: 'Görsel adresi https:// ile başlamalı.',
      linkUrl: 'Bağlantı /sayfa biçiminde ya da https:// ile başlamalı.',
    };
    return { status: 'error', message: messages[field] ?? 'Bilgileri kontrol et.' };
  }
  const supabase = await client();
  const { error } = await supabase.from('platform_posts').insert({
    title: parsed.data.title,
    body: parsed.data.body || null,
    image_url: parsed.data.imageUrl || null,
    link_url: parsed.data.linkUrl || null,
    pinned: parsed.data.pinned,
  });
  if (error) {
    console.error('[createPlatformPost]', error.code, error.message);
    return { status: 'error', message: 'Gönderi yayınlanamadı. Yetkini ve bilgileri kontrol et.' };
  }
  refresh();
  return { status: 'success', message: 'Gönderi ana sayfada yayınlandı.' };
}

const idSchema = z.object({ id: z.uuid() });

export async function updatePlatformPost(formData: FormData): Promise<void> {
  const parsed = idSchema.safeParse({ id: formData.get('id') });
  if (!parsed.success) return;
  const patch: { status?: 'published' | 'hidden'; pinned?: boolean } = {};
  const status = formData.get('status');
  if (status === 'published' || status === 'hidden') patch.status = status;
  const pinned = formData.get('pinned');
  if (pinned === 'true' || pinned === 'false') patch.pinned = pinned === 'true';
  if (Object.keys(patch).length === 0) return;
  const supabase = await client();
  const { error } = await supabase.from('platform_posts').update(patch).eq('id', parsed.data.id);
  if (error) console.error('[updatePlatformPost]', error.code, error.message);
  refresh();
}

export async function deletePlatformPost(formData: FormData): Promise<void> {
  const parsed = idSchema.safeParse({ id: formData.get('id') });
  if (!parsed.success) return;
  const supabase = await client();
  const { error } = await supabase.from('platform_posts').delete().eq('id', parsed.data.id);
  if (error) console.error('[deletePlatformPost]', error.code, error.message);
  refresh();
}
