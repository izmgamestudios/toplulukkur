// src/app/panel/[slug]/actions.ts
'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import {
  optionalEmailSchema,
  optionalPhoneSchema,
  slugSchema,
  stageSchema,
  type FormState,
} from '@/lib/domain';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const addContactSchema = z.object({
  fullName: z.string().trim().min(2, 'Ad soyad en az 2 karakter olmalı.').max(120),
  email: optionalEmailSchema,
  phone: optionalPhoneSchema,
  stage: stageSchema,
  consent: z.boolean(),
});

/** Resolves the community by slug through RLS: returns null if the caller is not staff/member. */
async function findCommunityId(slug: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from('communities').select('id').eq('slug', slug).maybeSingle();
  return { supabase, communityId: data?.id ?? null };
}

export async function addContact(
  slug: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect(`/giris?next=/panel/${encodeURIComponent(slug)}`);

  const slugResult = slugSchema.safeParse(slug);
  const parsed = addContactSchema.safeParse({
    fullName: formData.get('fullName'),
    email: formData.get('email') ?? '',
    phone: formData.get('phone') ?? '',
    stage: formData.get('stage') ?? 'lead',
    consent: formData.get('consent') === 'on',
  });

  if (!slugResult.success) return { status: 'error', message: 'Topluluk bulunamadı.' };
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Formu kontrol et.' };
  }

  const { supabase, communityId } = await findCommunityId(slugResult.data);
  if (!communityId) return { status: 'error', message: 'Topluluk bulunamadı.' };

  const { error } = await supabase.from('contacts').insert({
    community_id: communityId,
    full_name: parsed.data.fullName,
    email: parsed.data.email,
    phone: parsed.data.phone,
    stage: parsed.data.stage,
    source: 'manual',
    consent_at: parsed.data.consent ? new Date().toISOString() : null,
  });

  if (error) {
    if (error.code === '23505') {
      return { status: 'error', message: 'Bu e-posta bu toplulukta zaten kayıtlı.' };
    }
    if (error.code === '42501') {
      return { status: 'error', message: 'Kişi eklemek için kurucu, yönetici ya da moderatör olmalısın.' };
    }
    console.error('[addContact]', error.code, error.message);
    return { status: 'error', message: 'Kişi eklenemedi. Tekrar dene.' };
  }

  refresh();
  return { status: 'success', message: `${parsed.data.fullName} eklendi (+5 XP).` };
}

const moveStageSchema = z.object({
  contactId: z.uuid(),
  stage: stageSchema,
});

export async function moveContactStage(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect('/giris?next=/panel');

  const parsed = moveStageSchema.safeParse({
    contactId: formData.get('contactId'),
    stage: formData.get('stage'),
  });
  if (!parsed.success) return;

  const supabase = await createSupabaseServerClient();
  // RLS (contacts_staff_all) guarantees the caller is staff of the contact's community.
  const { error } = await supabase
    .from('contacts')
    .update({ stage: parsed.data.stage })
    .eq('id', parsed.data.contactId);

  if (error) {
    console.error('[moveContactStage]', error.code, error.message);
    return;
  }

  refresh();
}
