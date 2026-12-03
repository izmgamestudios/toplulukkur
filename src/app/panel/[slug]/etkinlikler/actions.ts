// src/app/panel/[slug]/etkinlikler/actions.ts
'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { slugSchema, type FormState } from '@/lib/domain';
import { localInputToIso } from '@/lib/time';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const eventSchema = z.object({
  title: z.string().trim().min(3, 'Başlık en az 3 karakter olmalı.').max(120),
  startsAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Tarih ve saat seç.')
    .transform((value, ctx) => {
      const iso = localInputToIso(value);
      if (!iso) {
        ctx.addIssue({ code: 'custom', message: 'Tarih geçersiz.' });
        return z.NEVER;
      }
      return iso;
    }),
  mode: z.enum(['online', 'offline', 'hybrid']),
  location: z
    .string()
    .trim()
    .max(200, 'Konum en fazla 200 karakter.')
    .transform((value) => (value === '' ? null : value)),
  description: z
    .string()
    .trim()
    .max(1000, 'Açıklama en fazla 1000 karakter.')
    .transform((value) => (value === '' ? null : value)),
});

export async function createEvent(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect(`/giris?next=/panel/${encodeURIComponent(slug)}/etkinlikler`);

  const slugResult = slugSchema.safeParse(slug);
  if (!slugResult.success) return { status: 'error', message: 'Topluluk bulunamadı.' };

  const parsed = eventSchema.safeParse({
    title: formData.get('title'),
    startsAt: formData.get('startsAt'),
    mode: formData.get('mode'),
    location: formData.get('location') ?? '',
    description: formData.get('description') ?? '',
  });
  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Formu kontrol et.' };
  }

  const supabase = await createSupabaseServerClient();
  const { data: community } = await supabase.from('communities').select('id').eq('slug', slugResult.data).maybeSingle();
  if (!community) return { status: 'error', message: 'Topluluk bulunamadı.' };

  const { error } = await supabase.from('events').insert({
    community_id: community.id,
    title: parsed.data.title,
    starts_at: parsed.data.startsAt,
    mode: parsed.data.mode,
    location: parsed.data.location,
    description: parsed.data.description,
  });

  if (error) {
    if (error.code === '42501') {
      return { status: 'error', message: 'Etkinlik eklemek için kurucu, yönetici ya da moderatör olmalısın.' };
    }
    console.error('[createEvent]', error.code, error.message);
    return { status: 'error', message: 'Etkinlik eklenemedi. Tekrar dene.' };
  }

  refresh();
  return { status: 'success', message: 'Etkinlik eklendi (+20 XP). Haftalık serini sürdür!' };
}

const attendanceSchema = z.object({
  eventId: z.uuid(),
  contactIds: z.array(z.uuid()).max(500),
});

/** Replaces the attendance set of one event with the checked contacts. */
export async function saveAttendance(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect('/giris?next=/panel');

  const parsed = attendanceSchema.safeParse({
    eventId: formData.get('eventId'),
    contactIds: formData.getAll('contactId'),
  });
  if (!parsed.success) return;

  const { eventId } = parsed.data;
  const wanted = new Set(parsed.data.contactIds);
  const supabase = await createSupabaseServerClient();

  const { data: existing, error: readError } = await supabase
    .from('event_attendance')
    .select('contact_id')
    .eq('event_id', eventId);
  if (readError) {
    console.error('[saveAttendance:read]', readError.code, readError.message);
    return;
  }

  const current = new Set((existing ?? []).map((row) => row.contact_id));
  const toAdd = [...wanted].filter((id) => !current.has(id));
  const toRemove = [...current].filter((id) => !wanted.has(id));

  if (toRemove.length > 0) {
    const { error } = await supabase
      .from('event_attendance')
      .delete()
      .eq('event_id', eventId)
      .in('contact_id', toRemove);
    if (error) console.error('[saveAttendance:delete]', error.code, error.message);
  }

  if (toAdd.length > 0) {
    // RLS + same-community trigger reject contacts from other communities.
    const { error } = await supabase
      .from('event_attendance')
      .insert(toAdd.map((contactId) => ({ event_id: eventId, contact_id: contactId })));
    if (error) console.error('[saveAttendance:insert]', error.code, error.message);
  }

  refresh();
}

const deleteSchema = z.object({ eventId: z.uuid() });

export async function deleteEvent(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect('/giris?next=/panel');

  const parsed = deleteSchema.safeParse({ eventId: formData.get('eventId') });
  if (!parsed.success) return;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('events').delete().eq('id', parsed.data.eventId);
  if (error) {
    console.error('[deleteEvent]', error.code, error.message);
    return;
  }
  refresh();
}
