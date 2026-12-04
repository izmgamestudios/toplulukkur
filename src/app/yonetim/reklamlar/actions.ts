// src/app/yonetim/reklamlar/actions.ts
'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import type { FormState } from '@/lib/domain';
import { createSupabaseServerClient } from '@/lib/supabase/server';

// Authorization: RLS policies on public.ads (is_platform_admin). Actions only validate input.
async function client() {
  const user = await getCurrentUser();
  if (!user) redirect('/giris?next=/yonetim/reklamlar');
  return createSupabaseServerClient();
}

const httpsUrl = z.url().refine((v) => v.startsWith('https://'), 'https');
const optionalDate = z
  .string()
  .trim()
  .transform((v) => (v === '' ? null : v))
  .refine((v) => v === null || !Number.isNaN(Date.parse(v)), 'date');

const adSchema = z.object({
  slot: z.enum(['header', 'sidebar', 'feed', 'list_top', 'list_bottom', 'content_top', 'content_bottom', 'footer', 'popup']),
  label: z.enum(['sponsor', 'destekci']),
  title: z.string().trim().min(2).max(80),
  body: z.string().trim().max(200),
  imageUrl: z.union([z.literal(''), httpsUrl]),
  targetUrl: httpsUrl,
  startsAt: optionalDate,
  endsAt: optionalDate,
});

/** datetime-local values are wall-clock Istanbul time (UTC+3 all year). */
function istanbulToIso(value: string | null): string | null {
  if (!value) return null;
  return new Date(`${value.length === 16 ? `${value}:00` : value}+03:00`).toISOString();
}

export async function createAd(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = adSchema.safeParse({
    slot: formData.get('slot'),
    label: formData.get('label'),
    title: formData.get('title'),
    body: formData.get('body') ?? '',
    imageUrl: formData.get('imageUrl') ?? '',
    targetUrl: formData.get('targetUrl'),
    startsAt: formData.get('startsAt') ?? '',
    endsAt: formData.get('endsAt') ?? '',
  });
  if (!parsed.success) {
    const field = String(parsed.error.issues[0]?.path[0]);
    const messages: Record<string, string> = {
      slot: 'Bir konum seç.',
      title: 'Başlık 2-80 karakter olmalı.',
      body: 'Açıklama en fazla 200 karakter olabilir.',
      imageUrl: 'Görsel adresi https:// ile başlamalı.',
      targetUrl: 'Bağlantı adresi https:// ile başlamalı.',
      startsAt: 'Başlangıç tarihi geçersiz.',
      endsAt: 'Bitiş tarihi geçersiz.',
    };
    return { status: 'error', message: messages[field] ?? 'Bilgileri kontrol et.' };
  }
  const startsAt = istanbulToIso(parsed.data.startsAt);
  const endsAt = istanbulToIso(parsed.data.endsAt);
  if (endsAt && Date.parse(endsAt) <= Date.parse(startsAt ?? new Date().toISOString())) {
    return { status: 'error', message: 'Bitiş tarihi başlangıçtan sonra olmalı.' };
  }

  const supabase = await client();
  const { error } = await supabase.from('ads').insert({
    slot: parsed.data.slot,
    label: parsed.data.label,
    title: parsed.data.title,
    body: parsed.data.body || null,
    image_url: parsed.data.imageUrl || null,
    target_url: parsed.data.targetUrl,
    ...(startsAt ? { starts_at: startsAt } : {}),
    ends_at: endsAt,
  });
  if (error) {
    console.error('[createAd]', error.code, error.message);
    return { status: 'error', message: 'Kayıt eklenemedi. Yetkini ve bilgileri kontrol et.' };
  }
  refresh();
  return { status: 'success', message: 'Sponsor alanı eklendi.' };
}

const idSchema = z.object({ id: z.uuid() });

export async function toggleAd(formData: FormData): Promise<void> {
  const parsed = idSchema.safeParse({ id: formData.get('id') });
  if (!parsed.success) return;
  const active = formData.get('active') === 'true';
  const supabase = await client();
  const { error } = await supabase.from('ads').update({ is_active: active }).eq('id', parsed.data.id);
  if (error) console.error('[toggleAd]', error.code, error.message);
  refresh();
}

export async function deleteAd(formData: FormData): Promise<void> {
  const parsed = idSchema.safeParse({ id: formData.get('id') });
  if (!parsed.success) return;
  const supabase = await client();
  const { error } = await supabase.from('ads').delete().eq('id', parsed.data.id);
  if (error) console.error('[deleteAd]', error.code, error.message);
  refresh();
}
