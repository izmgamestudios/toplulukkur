// src/app/panel/actions.ts
'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { slugSchema, type FormState } from '@/lib/domain';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const createCommunitySchema = z.object({
  name: z.string().trim().min(3, 'Topluluk adı en az 3 karakter olmalı.').max(80),
  slug: slugSchema,
  description: z.string().trim().max(500, 'Açıklama en fazla 500 karakter olabilir.'),
});

export async function createCommunity(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect('/giris?next=/panel');

  const parsed = createCommunitySchema.safeParse({
    name: formData.get('name'),
    slug: formData.get('slug'),
    description: formData.get('description') ?? '',
  });

  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Formu kontrol et.' };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc('create_community', {
    p_name: parsed.data.name,
    p_slug: parsed.data.slug,
    p_description: parsed.data.description || null,
  });

  if (error) {
    if (error.code === '23505') {
      return { status: 'error', message: 'Bu adres alınmış. Başka bir adres dene.' };
    }
    if (error.message.includes('community_limit_reached')) {
      return {
        status: 'error',
        message: 'Ücretsiz planda 1 topluluk açabilirsin. Daha fazlası için Pro planı yakında.',
      };
    }
    console.error('[createCommunity]', error.code, error.message);
    return { status: 'error', message: 'Topluluk oluşturulamadı. Tekrar dene.' };
  }

  redirect(`/panel/${data.slug}`);
}
