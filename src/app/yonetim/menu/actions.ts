// src/app/yonetim/menu/actions.ts
'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import type { FormState } from '@/lib/domain';
import { MENU_ICONS } from '@/lib/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const hrefSchema = z
  .string()
  .trim()
  .max(300)
  .refine((v) => (/^\/[A-Za-z0-9/_?=&#%.-]*$/.test(v) && !v.startsWith('//')) || /^https:\/\/[^\s/$.?#][^\s]*$/i.test(v), {
    message: 'Bağlantı "/" ile başlamalı ya da https:// olmalı.',
  });

const itemSchema = z.object({
  group_label: z.string().trim().min(2, 'Grup adı en az 2 karakter.').max(40),
  title: z.string().trim().min(2, 'Başlık en az 2 karakter.').max(60),
  description: z.string().trim().max(120),
  href: hrefSchema,
  icon: z.enum(MENU_ICONS),
  image_url: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === '' || /^https:\/\/[^\s/$.?#][^\s]*$/i.test(v), { message: 'Görsel adresi https:// ile başlamalı.' }),
  sort_order: z.coerce.number().int().min(0).max(999),
});

async function client() {
  const user = await getCurrentUser();
  if (!user) redirect('/giris?next=/yonetim/menu');
  return createSupabaseServerClient();
}

/** Creates a mega menu item. Authorization: nav_items admin RLS policies. */
export async function createNavItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = itemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Formu kontrol et.' };
  const supabase = await client();
  const { error } = await supabase.from('nav_items').insert({
    ...parsed.data,
    description: parsed.data.description || null,
    image_url: parsed.data.image_url || null,
  });
  if (error) {
    console.error('[createNavItem]', error.code, error.message);
    return { status: 'error', message: 'Menü öğesi eklenemedi.' };
  }
  refresh();
  return { status: 'success', message: 'Menü öğesi eklendi.' };
}

const updateSchema = z.object({
  id: z.uuid(),
  action: z.enum(['toggle', 'delete', 'sort']),
  is_active: z.enum(['true', 'false']).optional(),
  sort_order: z.coerce.number().int().min(0).max(999).optional(),
});

export async function updateNavItem(formData: FormData): Promise<void> {
  const parsed = updateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const supabase = await client();
  const { id, action } = parsed.data;
  const { error } =
    action === 'delete'
      ? await supabase.from('nav_items').delete().eq('id', id)
      : action === 'toggle'
        ? await supabase.from('nav_items').update({ is_active: parsed.data.is_active !== 'true' }).eq('id', id)
        : await supabase.from('nav_items').update({ sort_order: parsed.data.sort_order ?? 0 }).eq('id', id);
  if (error) console.error('[updateNavItem]', error.code, error.message);
  refresh();
}
