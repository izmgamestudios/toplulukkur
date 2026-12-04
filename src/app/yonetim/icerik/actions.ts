// src/app/yonetim/icerik/actions.ts
'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const schema = z.object({ postId: z.uuid(), action: z.enum(['hide', 'publish', 'delete']) });

/** Moderates a community post. Authorization: posts_staff_or_admin_* RLS policies (is_platform_admin). */
export async function moderatePost(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect('/giris?next=/yonetim/icerik');
  const parsed = schema.safeParse({ postId: formData.get('postId'), action: formData.get('action') });
  if (!parsed.success) return;

  const supabase = await createSupabaseServerClient();
  const query =
    parsed.data.action === 'delete'
      ? supabase.from('community_posts').delete().eq('id', parsed.data.postId)
      : supabase
          .from('community_posts')
          .update({ status: parsed.data.action === 'hide' ? 'hidden' : 'published' })
          .eq('id', parsed.data.postId);
  const { error } = await query;
  if (error) console.error('[moderatePost]', error.code, error.message);
  refresh();
}
