// src/app/yonetim/topluluklar/actions.ts
'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const schema = z.object({ communityId: z.uuid(), makePublic: z.enum(['true', 'false']) });

/** Hide or publish a community. Authorization is enforced in admin_set_community_visibility(). */
export async function setCommunityVisibility(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect('/giris?next=/yonetim/topluluklar');

  const parsed = schema.safeParse({ communityId: formData.get('communityId'), makePublic: formData.get('makePublic') });
  if (!parsed.success) return;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('admin_set_community_visibility', {
    p_community: parsed.data.communityId,
    p_public: parsed.data.makePublic === 'true',
  });
  if (error) {
    console.error('[setCommunityVisibility]', error.code, error.message);
    return;
  }
  refresh();
}
