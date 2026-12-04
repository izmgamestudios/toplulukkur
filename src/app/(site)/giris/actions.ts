// src/app/giris/actions.ts
'use server';

import { z } from 'zod';
import { safeNextPath, type FormState } from '@/lib/domain';
import { getPublicEnv, hasSupabaseEnv } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  next: z.string().optional(),
});

export async function sendMagicLink(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    next: formData.get('next') ?? undefined,
  });

  if (!parsed.success) {
    return { status: 'error', message: 'Geçerli bir e-posta adresi gir.' };
  }

  if (!hasSupabaseEnv()) {
    return { status: 'error', message: 'Girişler çok yakında açılıyor; topluluk veritabanı kuruluyor.' };
  }

  const { siteUrl } = getPublicEnv();
  const next = safeNextPath(parsed.data.next);
  const redirectTo = new URL('/auth/callback', siteUrl);
  redirectTo.searchParams.set('next', next);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { emailRedirectTo: redirectTo.toString(), shouldCreateUser: true },
  });

  if (error) {
    // Do not echo provider errors to the client (rate limits, config details).
    console.error('[sendMagicLink]', error.status, error.code);
    return { status: 'error', message: 'Bağlantı gönderilemedi. Birkaç dakika sonra tekrar dene.' };
  }

  return {
    status: 'success',
    message: `${parsed.data.email} adresine giriş bağlantısı gönderdik. Gelen kutunu kontrol et.`,
  };
}
