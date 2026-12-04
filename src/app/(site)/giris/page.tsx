// src/app/giris/page.tsx
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { safeNextPath } from '@/lib/domain';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Giriş yap' };

export default function LoginPage({ searchParams }: PageProps<'/giris'>) {
  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold tracking-tight">Topluluk Kur’a giriş</h1>
      <p className="mt-2 text-muted">
        Şifre yok. E-posta adresine tek kullanımlık bir giriş bağlantısı gönderiyoruz; hesabın yoksa
        otomatik oluşturulur.
      </p>
      <div className="mt-8 rounded-2xl border border-line bg-white p-6">
        <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-canvas" />}>
          <LoginFormWithParams searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginFormWithParams({
  searchParams,
}: {
  searchParams: PageProps<'/giris'>['searchParams'];
}) {
  const params = await searchParams;
  const rawNext = typeof params.next === 'string' ? params.next : undefined;
  const hasError = params.hata === 'baglanti';

  return (
    <>
      {hasError ? (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          Giriş bağlantısının süresi dolmuş ya da geçersiz. Yeni bir bağlantı iste.
        </p>
      ) : null}
      <LoginForm next={safeNextPath(rawNext)} />
    </>
  );
}
