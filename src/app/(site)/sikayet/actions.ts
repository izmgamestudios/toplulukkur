// src/app/(site)/sikayet/actions.ts
'use server';

import { z } from 'zod';
import { SLUG_PATTERN, type FormState } from '@/lib/domain';
import { hasSupabaseEnv } from '@/lib/env';
import { CONTACT_EMAIL } from '@/lib/site';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const schema = z.object({
  category: z.enum(['para_bagis', 'taciz', 'irkcilik_nefret', 'zorbalik', 'dolandiricilik', 'cocuk_guvenligi', 'sahte_hesap', 'spam', 'diger'], {
    error: 'Bir kategori seç.',
  }),
  description: z.string().trim().min(10, 'Ne olduğunu en az 10 karakterle anlat.').max(4000),
  community: z
    .string()
    .trim()
    .toLowerCase()
    .transform((v) => v.replace(/^.*\/c\//, '').replace(/[/?#].*$/, ''))
    .refine((v) => v === '' || SLUG_PATTERN.test(v), { message: 'Topluluk adresi geçersiz.' }),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .refine((v) => v === '' || z.email().safeParse(v).success, { message: 'E-posta geçersiz.' }),
});

const DONE: FormState = {
  status: 'success',
  message: 'Bildirimin alındı. Yönetim ekibi inceleyecek. Acil bir durum varsa 112’yi aramayı unutma.',
};

/** Anyone can report (anon included). Storage, validation and rate limiting live in submit_report(). */
export async function submitReport(_prev: FormState, formData: FormData): Promise<FormState> {
  if (String(formData.get('website') ?? '').trim() !== '') return DONE; // honeypot

  const parsed = schema.safeParse({
    category: formData.get('category'),
    description: formData.get('description') ?? '',
    community: formData.get('community') ?? '',
    email: formData.get('email') ?? '',
  });
  if (!parsed.success) return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Formu kontrol et.' };

  if (!hasSupabaseEnv()) {
    return { status: 'error', message: `Form şu an kapalı. Lütfen ${CONTACT_EMAIL} adresine yaz.` };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('submit_report', {
    p_category: parsed.data.category,
    p_description: parsed.data.description,
    p_community_slug: parsed.data.community || null,
    p_contact_email: parsed.data.email || null,
  });
  if (error) {
    if (error.message.includes('rate_limited')) {
      return { status: 'error', message: `Bu topluluk için çok sayıda bildirim geldi; inceleniyor. Ek bilgi için ${CONTACT_EMAIL}.` };
    }
    console.error('[submitReport]', error.code, error.message);
    return { status: 'error', message: `Bildirim gönderilemedi. ${CONTACT_EMAIL} adresine de yazabilirsin.` };
  }
  return DONE;
}
