// src/app/(site)/sifre-yenile/new-password-form.tsx
'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { FormMessage } from '@/components/form-message';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState } from '@/lib/domain';
import { updatePassword } from '../giris/actions';

const INPUT = 'mt-1 w-full rounded-xl border border-line bg-white px-4 py-3';

export function NewPasswordForm() {
  const [state, formAction] = useActionState(updatePassword, initialFormState);
  if (state.status === 'success') {
    return (
      <div className="space-y-4">
        <FormMessage state={state} />
        <Link href="/panel" className="block rounded-xl bg-brand-600 px-4 py-3 text-center font-semibold text-white hover:bg-brand-700">
          Panele git
        </Link>
      </div>
    );
  }
  return (
    <form action={formAction} className="space-y-4">
      <label className="block">
        <span className="text-sm font-medium">Yeni şifre</span>
        <input type="password" name="password" required minLength={8} maxLength={72} autoComplete="new-password" className={INPUT} />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Yeni şifre (tekrar)</span>
        <input type="password" name="passwordAgain" required minLength={8} maxLength={72} autoComplete="new-password" className={INPUT} />
      </label>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Kaydediliyor…">Şifreyi güncelle</SubmitButton>
    </form>
  );
}
