// src/app/(site)/sifre-yenile/page.tsx
import type { Metadata } from 'next';
import { NewPasswordForm } from './new-password-form';

export const metadata: Metadata = { title: 'Yeni şifre belirle', robots: { index: false } };

export default function NewPasswordPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold tracking-tight">Yeni şifre belirle</h1>
      <p className="mt-2 text-muted">En az 8 karakterli, başka yerde kullanmadığın bir şifre seç.</p>
      <div className="mt-8 rounded-2xl border border-line bg-white p-6">
        <NewPasswordForm />
      </div>
    </main>
  );
}
