// src/app/panel/[slug]/profil/actions.ts
'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { slugSchema, type FormState } from '@/lib/domain';
import { isHttpsUrl } from '@/lib/media';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const SIZE_TIERS = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024] as const;

const profileSchema = z.object({
  description: z.string().trim().max(500),
  about: z.string().trim().max(5000),
  cover_url: z.string().trim().max(2048).refine((v) => v === '' || isHttpsUrl(v), { message: 'Kapak görseli https:// ile başlamalı.' }),
  size_tier: z
    .string()
    .transform((v) => (v === '' ? null : Number(v)))
    .refine((v) => v === null || (SIZE_TIERS as readonly number[]).includes(v), { message: 'Geçersiz katılımcı ölçeği.' }),
  waiver_text: z.string().trim().max(10000),
  consent_text: z.string().trim().max(10000),
  city: z.string().trim().max(80),
  country_code: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => v === '' || /^[A-Z]{2}$/.test(v), { message: 'Ülke kodu 2 harf olmalı (ör. TR).' }),
  lat: z.string().transform((v) => (v === '' ? null : Number(v))).refine((v) => v === null || (Number.isFinite(v) && v >= -90 && v <= 90), { message: 'Konum geçersiz.' }),
  lng: z.string().transform((v) => (v === '' ? null : Number(v))).refine((v) => v === null || (Number.isFinite(v) && v >= -180 && v <= 180), { message: 'Konum geçersiz.' }),
});

/**
 * Owner/admin edits the public profile and rules. RLS (communities update policy) is the authority;
 * verified/is_official/owner_id are additionally locked by the communities_trust_guard trigger.
 */
export async function updateProfile(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect(`/giris?next=/panel/${encodeURIComponent(slug)}/profil`);
  if (!slugSchema.safeParse(slug).success) return { status: 'error', message: 'Topluluk bulunamadı.' };

  const parsed = profileSchema.safeParse({
    description: formData.get('description') ?? '',
    about: formData.get('about') ?? '',
    cover_url: formData.get('cover_url') ?? '',
    size_tier: formData.get('size_tier') ?? '',
    waiver_text: formData.get('waiver_text') ?? '',
    consent_text: formData.get('consent_text') ?? '',
    city: formData.get('city') ?? '',
    country_code: formData.get('country_code') ?? '',
    lat: formData.get('lat') ?? '',
    lng: formData.get('lng') ?? '',
  });
  if (!parsed.success) return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Formu kontrol et.' };

  const d = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('communities')
    .update({
      description: d.description || null,
      about: d.about || null,
      cover_url: d.cover_url || null,
      size_tier: d.size_tier as (typeof SIZE_TIERS)[number] | null,
      waiver_text: d.waiver_text || null,
      consent_text: d.consent_text || null,
      city: d.city || null,
      country_code: d.country_code || null,
      lat: d.lat !== null && d.lng !== null ? d.lat : null,
      lng: d.lat !== null && d.lng !== null ? d.lng : null,
    })
    .eq('slug', slug)
    .select('id');
  if (error || !data?.length) {
    if (error) console.error('[updateProfile]', error.code, error.message);
    return { status: 'error', message: 'Kaydedilemedi. Bu ayarları yalnızca kurucu ve yöneticiler değiştirebilir.' };
  }
  refresh();
  return { status: 'success', message: 'Profil ve kurallar kaydedildi.' };
}
