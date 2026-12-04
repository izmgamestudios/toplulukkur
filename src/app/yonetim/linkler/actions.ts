// src/app/yonetim/linkler/actions.ts
'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const reviewSchema = z.object({
  linkId: z.uuid(),
  decision: z.enum(['approved', 'rejected']),
  note: z.string().trim().max(300),
});

/** Platform admin decision. Authorization is enforced in review_link() (is_platform_admin). */
export async function reviewLink(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect('/giris?next=/yonetim/linkler');

  const parsed = reviewSchema.safeParse({
    linkId: formData.get('linkId'),
    decision: formData.get('decision'),
    note: formData.get('note') ?? '',
  });
  if (!parsed.success) return;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('review_link', {
    p_link: parsed.data.linkId,
    p_status: parsed.data.decision,
    p_note: parsed.data.note || null,
  });

  if (error) {
    console.error('[reviewLink]', error.code, error.message);
    return;
  }
  refresh();
}
