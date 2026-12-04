// src/app/yonetim/sikayetler/actions.ts
'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const schema = z.object({
  reportId: z.uuid(),
  status: z.enum(['open', 'reviewing', 'resolved', 'rejected']),
  note: z.string().trim().max(2000),
});

/** Updates a report's status and private admin note. Authorization: reports_admin_update RLS. */
export async function updateReport(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect('/giris?next=/yonetim/sikayetler');
  const parsed = schema.safeParse({ reportId: formData.get('reportId'), status: formData.get('status'), note: formData.get('note') ?? '' });
  if (!parsed.success) return;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('reports')
    .update({ status: parsed.data.status, admin_note: parsed.data.note || null, updated_at: new Date().toISOString() })
    .eq('id', parsed.data.reportId);
  if (error) console.error('[updateReport]', error.code, error.message);
  refresh();
}
