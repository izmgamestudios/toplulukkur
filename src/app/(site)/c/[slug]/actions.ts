// src/app/(site)/c/[slug]/actions.ts
'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { optionalPhoneSchema, slugSchema, type FormState } from '@/lib/domain';
import { hasSupabaseEnv } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const joinSchema = z.object({
  fullName: z.string().trim().min(2, 'Ad soyad en az 2 karakter olmalı.').max(120),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email('Geçerli bir e-posta adresi gir.')),
  phone: optionalPhoneSchema,
  consent: z.literal(true, { error: 'Devam etmek için aydınlatma metnini onaylamalısın.' }),
  waiver: z.boolean(),
  // Unknown values are dropped rather than rejected: a tampered field must not block a real sign-up.
  source: z.enum(['qr', 'link-dizini', 'harita']).nullable().catch(null),
});

const SUCCESS: FormState = {
  status: 'success',
  message: 'Başvurun alındı! Topluluk ekibi seninle iletişime geçecek.',
};

export async function submitJoinRequest(
  slug: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  // Honeypot: bots fill hidden fields. Pretend success, store nothing.
  if (String(formData.get('website') ?? '').trim() !== '') return SUCCESS;

  const slugResult = slugSchema.safeParse(slug);
  if (!slugResult.success) return { status: 'error', message: 'Topluluk bulunamadı.' };

  const parsed = joinSchema.safeParse({
    fullName: formData.get('fullName'),
    email: formData.get('email'),
    phone: formData.get('phone') ?? '',
    consent: formData.get('consent') === 'on',
    waiver: formData.get('waiver') === 'on',
    source: formData.get('source'),
  });

  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Formu kontrol et.' };
  }

  if (!hasSupabaseEnv()) return { status: 'error', message: 'Başvurular çok yakında açılıyor.' };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('submit_join_request', {
    p_slug: slugResult.data,
    p_full_name: parsed.data.fullName,
    p_email: parsed.data.email,
    p_phone: parsed.data.phone,
    p_consent: parsed.data.consent,
    p_source: parsed.data.source,
    p_waiver: parsed.data.waiver,
  });

  if (error) {
    if (error.message.includes('waiver_required')) {
      return { status: 'error', message: 'Katılmak için topluluğun gönüllü katılım feragatnamesini onaylamalısın.' };
    }
    if (error.message.includes('community_not_found')) {
      return { status: 'error', message: 'Bu topluluk artık başvuru kabul etmiyor.' };
    }
    console.error('[submitJoinRequest]', error.code, error.message);
    return { status: 'error', message: 'Başvuru gönderilemedi. Tekrar dene.' };
  }

  return SUCCESS;
}

/** Logged-in member joins with their account (role: üye). Authorization + waiver check: join_community(). */
export async function joinAsMember(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  if (!slugSchema.safeParse(slug).success) return { status: 'error', message: 'Topluluk bulunamadı.' };
  const user = await getCurrentUser();
  if (!user) redirect(`/giris?next=/c/${encodeURIComponent(slug)}`);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('join_community', { p_slug: slug, p_waiver: formData.get('waiver') === 'on' });
  if (error) {
    if (error.message.includes('waiver_required')) {
      return { status: 'error', message: 'Üye olmak için feragatnameyi onaylamalısın.' };
    }
    console.error('[joinAsMember]', error.code, error.message);
    return { status: 'error', message: 'Üyelik tamamlanamadı. Tekrar dene.' };
  }
  refresh();
  return { status: 'success', message: 'Artık üyesin! Etkinlik ve paylaşımlar panelinde görünecek.' };
}

export async function leaveAsMember(slug: string): Promise<void> {
  if (!slugSchema.safeParse(slug).success) return;
  const user = await getCurrentUser();
  if (!user) redirect('/giris');
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('leave_community', { p_slug: slug });
  if (error) console.error('[leaveAsMember]', error.code, error.message);
  refresh();
}
