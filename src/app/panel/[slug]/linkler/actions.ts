// src/app/panel/[slug]/linkler/actions.ts
'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { slugSchema, type FormState } from '@/lib/domain';
import { linkInputSchema } from '@/lib/links';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function addLink(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect(`/giris?next=/panel/${encodeURIComponent(slug)}/linkler`);

  const slugResult = slugSchema.safeParse(slug);
  if (!slugResult.success) return { status: 'error', message: 'Topluluk bulunamadı.' };

  const parsed = linkInputSchema.safeParse({
    type: formData.get('type'),
    title: formData.get('title'),
    url: formData.get('url') ?? '',
    scope: formData.get('scope'),
    countryCode: formData.get('countryCode') ?? '',
    city: formData.get('city') ?? '',
    lat: formData.get('lat') ?? '',
    lng: formData.get('lng') ?? '',
  });

  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Formu kontrol et.' };
  }

  const supabase = await createSupabaseServerClient();
  const { data: community } = await supabase
    .from('communities')
    .select('id')
    .eq('slug', slugResult.data)
    .maybeSingle();
  if (!community) return { status: 'error', message: 'Topluluk bulunamadı.' };

  const { error } = await supabase.from('community_links').insert({ community_id: community.id, ...parsed.data });

  if (error) {
    if (error.code === '42501') {
      return { status: 'error', message: 'Link eklemek için kurucu, yönetici ya da moderatör olmalısın.' };
    }
    if (error.code === '23514') {
      return { status: 'error', message: 'Bağlantı seçtiğin platformla eşleşmiyor.' };
    }
    console.error('[addLink]', error.code, error.message);
    return { status: 'error', message: 'Link eklenemedi. Tekrar dene.' };
  }

  refresh();
  return {
    status: 'success',
    message: 'Link onaya gönderildi. Topluluk Kur ekibi onayladığında yayına girer (+15 XP).',
  };
}

const deleteSchema = z.object({ linkId: z.uuid() });

export async function deleteLink(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect('/giris?next=/panel');

  const parsed = deleteSchema.safeParse({ linkId: formData.get('linkId') });
  if (!parsed.success) return;

  const supabase = await createSupabaseServerClient();
  // RLS: only owner/admin of the community (or a platform admin) can delete.
  const { error } = await supabase.from('community_links').delete().eq('id', parsed.data.linkId);
  if (error) {
    console.error('[deleteLink]', error.code, error.message);
    return;
  }
  refresh();
}
