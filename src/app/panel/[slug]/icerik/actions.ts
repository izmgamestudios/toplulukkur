// src/app/panel/[slug]/icerik/actions.ts
'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { slugSchema, type FormState } from '@/lib/domain';
import { isHttpsUrl, VIDEO_URL } from '@/lib/media';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const postSchema = z
  .object({
    kind: z.enum(['text', 'image', 'video']),
    title: z.string().trim().max(120),
    body: z.string().trim().max(5000),
    media_url: z.string().trim().max(2048),
  })
  .superRefine((v, ctx) => {
    if (v.kind === 'text' && v.body.length < 2) ctx.addIssue({ code: 'custom', message: 'Yazı içeriği boş olamaz.' });
    if (v.kind === 'image' && !isHttpsUrl(v.media_url))
      ctx.addIssue({ code: 'custom', message: 'Görsel adresi https:// ile başlayan bir bağlantı olmalı.' });
    if (v.kind === 'video' && !VIDEO_URL.test(v.media_url))
      ctx.addIssue({ code: 'custom', message: 'Video için YouTube ya da Vimeo bağlantısı gir.' });
  });

/** Staff-only (posts_staff_insert RLS). Text posts never carry a media URL. */
export async function createPost(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect(`/giris?next=/panel/${encodeURIComponent(slug)}/icerik`);
  if (!slugSchema.safeParse(slug).success) return { status: 'error', message: 'Topluluk bulunamadı.' };

  const parsed = postSchema.safeParse({
    kind: formData.get('kind'),
    title: formData.get('title') ?? '',
    body: formData.get('body') ?? '',
    media_url: formData.get('media_url') ?? '',
  });
  if (!parsed.success) return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Formu kontrol et.' };

  const supabase = await createSupabaseServerClient();
  const { data: community } = await supabase.from('communities').select('id').eq('slug', slug).maybeSingle();
  if (!community) return { status: 'error', message: 'Topluluk bulunamadı.' };

  const { kind, title, body, media_url } = parsed.data;
  const { error } = await supabase.from('community_posts').insert({
    community_id: community.id,
    kind,
    title: title || null,
    body: body || null,
    media_url: kind === 'text' ? null : media_url,
    created_by: user.id,
  });
  if (error) {
    console.error('[createPost]', error.code, error.message);
    return { status: 'error', message: error.code === '42501' ? 'İçerik eklemek için ekip yetkisi gerekiyor.' : 'İçerik eklenemedi.' };
  }
  refresh();
  return { status: 'success', message: 'Paylaşıldı. Topluluk sayfanda görünüyor.' };
}

const modSchema = z.object({ postId: z.uuid(), action: z.enum(['hide', 'publish', 'delete']) });

export async function moderateOwnPost(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect('/giris');
  const parsed = modSchema.safeParse({ postId: formData.get('postId'), action: formData.get('action') });
  if (!parsed.success) return;
  const supabase = await createSupabaseServerClient();
  const { error } =
    parsed.data.action === 'delete'
      ? await supabase.from('community_posts').delete().eq('id', parsed.data.postId)
      : await supabase
          .from('community_posts')
          .update({ status: parsed.data.action === 'hide' ? 'hidden' : 'published' })
          .eq('id', parsed.data.postId);
  if (error) console.error('[moderateOwnPost]', error.code, error.message);
  refresh();
}
