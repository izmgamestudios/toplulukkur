// src/app/(site)/sifre-sifirla/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { ResetRequestForm } from './reset-request-form';

export const metadata: Metadata = { title: 'Şifremi unuttum' };

export default function PasswordResetRequestPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold tracking-tight">Şifreni yenile</h1>
      <p className="mt-2 text-muted">
        Hesabının e-posta adresini yaz; yeni şifre belirlemen için bir bağlantı gönderelim.
      </p>
      <div className="mt-8 rounded-2xl border border-line bg-white p-6">
        <ResetRequestForm />
      </div>
      <p className="mt-4 text-center text-sm">
        <Link href="/giris" className="text-brand-700 underline">
          Girişe dön
        </Link>
      </p>
    </main>
  );
}
