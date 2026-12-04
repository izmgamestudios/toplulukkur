// src/app/(site)/giris/actions.ts
'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { safeNextPath, type FormState } from '@/lib/domain';
import { getLoginLookupSecret, getPublicEnv, hasSupabaseEnv } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const SETUP_MESSAGE = 'Girişler çok yakında açılıyor; topluluk veritabanı kuruluyor.';
// One message for every failed sign-in so the form never reveals which accounts exist.
const BAD_CREDENTIALS = 'E-posta/kullanıcı adı ya da şifre hatalı.';

const emailSchema = z.string().trim().toLowerCase().pipe(z.email());
const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9](?:[a-z0-9_.]{1,28})[a-z0-9]$/);
const passwordSchema = z.string().min(8).max(72);

function confirmUrl(next: string): string {
  const { siteUrl } = getPublicEnv();
  const url = new URL('/auth/confirm', siteUrl);
  url.searchParams.set('next', next);
  return url.toString();
}

export async function signInWithPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const identifier = String(formData.get('identifier') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const next = safeNextPath(String(formData.get('next') ?? ''));

  if (!identifier || !password) {
    return { status: 'error', message: 'E-posta ya da kullanıcı adını ve şifreni gir.' };
  }
  if (!hasSupabaseEnv()) return { status: 'error', message: SETUP_MESSAGE };

  const supabase = await createSupabaseServerClient();
  let email: string | null = null;

  const asEmail = emailSchema.safeParse(identifier);
  if (asEmail.success) {
    email = asEmail.data;
  } else {
    const asUsername = usernameSchema.safeParse(identifier);
    const secret = getLoginLookupSecret();
    if (asUsername.success && secret) {
      const { data } = await supabase.rpc('resolve_login_email', {
        p_identifier: asUsername.data,
        p_secret: secret,
      });
      email = typeof data === 'string' ? data : null;
    } else if (asUsername.success && !secret) {
      return {
        status: 'error',
        message: 'Kullanıcı adıyla giriş henüz etkin değil. Lütfen e-posta adresinle giriş yap.',
      };
    }
  }

  if (!email) return { status: 'error', message: BAD_CREDENTIALS };

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === 'email_not_confirmed') {
      return {
        status: 'error',
        message: 'E-posta adresin henüz onaylanmamış. Gelen kutundaki onay bağlantısına tıkla.',
      };
    }
    console.error('[signInWithPassword]', error.status, error.code);
    return { status: 'error', message: BAD_CREDENTIALS };
  }

  const { data: suspended } = await supabase.rpc('my_account_suspended');
  if (suspended === true) {
    await supabase.auth.signOut();
    return {
      status: 'error',
      message: 'Hesabın askıya alınmış. Bilgi için iletişim sayfasından bize yaz.',
    };
  }

  redirect(next);
}

const signUpSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export async function signUpWithPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = signUpSchema.safeParse({
    displayName: formData.get('displayName'),
    username: formData.get('username'),
    email: formData.get('email'),
    password: formData.get('password'),
  });
  const next = safeNextPath(String(formData.get('next') ?? ''));

  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    const messages: Record<string, string> = {
      displayName: 'Adını en az 2 karakter olacak şekilde yaz.',
      username:
        'Kullanıcı adı 3-30 karakter olmalı; küçük harf, rakam, nokta ve alt çizgi kullanabilirsin.',
      email: 'Geçerli bir e-posta adresi gir.',
      password: 'Şifre en az 8 karakter olmalı.',
    };
    return { status: 'error', message: messages[String(field)] ?? 'Bilgileri kontrol et.' };
  }
  if (formData.get('terms') !== 'on') {
    return { status: 'error', message: 'Devam etmek için topluluk kurallarını ve KVKK metnini kabul etmelisin.' };
  }
  if (!hasSupabaseEnv()) return { status: 'error', message: SETUP_MESSAGE };

  const supabase = await createSupabaseServerClient();
  const { data: available } = await supabase.rpc('username_available', {
    p_username: parsed.data.username,
  });
  if (available !== true) {
    return { status: 'error', message: 'Bu kullanıcı adı alınmış ya da kullanılamıyor. Başka bir tane dene.' };
  }

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: confirmUrl(next),
      data: { username: parsed.data.username, display_name: parsed.data.displayName },
    },
  });

  if (error) {
    console.error('[signUpWithPassword]', error.status, error.code);
    if (error.code === 'weak_password') {
      return { status: 'error', message: 'Şifre çok zayıf. Daha uzun ve tahmin edilmesi zor bir şifre seç.' };
    }
    return { status: 'error', message: 'Kayıt tamamlanamadı. Birkaç dakika sonra tekrar dene.' };
  }

  // Auto-confirm disabled (default): no session yet, the member confirms by e-mail first.
  if (data.session) redirect(next);

  // Same message whether or not the address was already registered (no account enumeration).
  return {
    status: 'success',
    message: `${parsed.data.email} adresine onay bağlantısı gönderdik. Bağlantıya tıkladıktan sonra giriş yapabilirsin.`,
  };
}

export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = emailSchema.safeParse(formData.get('email'));
  if (!parsed.success) return { status: 'error', message: 'Geçerli bir e-posta adresi gir.' };
  if (!hasSupabaseEnv()) return { status: 'error', message: SETUP_MESSAGE };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: confirmUrl('/sifre-yenile'),
  });
  if (error) console.error('[requestPasswordReset]', error.status, error.code);

  return {
    status: 'success',
    message: 'Bu adresle bir hesap varsa şifre yenileme bağlantısı gönderdik. Gelen kutunu kontrol et.',
  };
}

export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const password = passwordSchema.safeParse(formData.get('password'));
  if (!password.success) return { status: 'error', message: 'Şifre en az 8 karakter olmalı.' };
  if (formData.get('password') !== formData.get('passwordAgain')) {
    return { status: 'error', message: 'Şifreler birbiriyle aynı değil.' };
  }
  if (!hasSupabaseEnv()) return { status: 'error', message: SETUP_MESSAGE };

  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return { status: 'error', message: 'Bağlantının süresi dolmuş. Yeni bir şifre yenileme bağlantısı iste.' };
  }
  const { error } = await supabase.auth.updateUser({ password: password.data });
  if (error) {
    console.error('[updatePassword]', error.status, error.code);
    return { status: 'error', message: 'Şifre güncellenemedi. Farklı bir şifre dene.' };
  }
  return { status: 'success', message: 'Şifren güncellendi.' };
}

const magicSchema = z.object({ email: emailSchema, next: z.string().optional() });

export async function sendMagicLink(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = magicSchema.safeParse({
    email: formData.get('email'),
    next: formData.get('next') ?? undefined,
  });
  if (!parsed.success) return { status: 'error', message: 'Geçerli bir e-posta adresi gir.' };
  if (!hasSupabaseEnv()) return { status: 'error', message: SETUP_MESSAGE };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { emailRedirectTo: confirmUrl(safeNextPath(parsed.data.next)), shouldCreateUser: false },
  });
  if (error && error.code !== 'otp_disabled' && error.code !== 'user_not_found') {
    console.error('[sendMagicLink]', error.status, error.code);
    return { status: 'error', message: 'Bağlantı gönderilemedi. Birkaç dakika sonra tekrar dene.' };
  }
  return {
    status: 'success',
    message: 'Bu adresle bir hesap varsa giriş bağlantısı gönderdik. Gelen kutunu kontrol et.',
  };
}
