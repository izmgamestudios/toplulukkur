// src/app/giris/login-form.tsx
'use client';

import { useActionState } from 'react';
import { FormMessage } from '@/components/form-message';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState } from '@/lib/domain';
import { sendMagicLink } from './actions';

export function LoginForm({ next }: { next: string }) {
  const [state, formAction] = useActionState(sendMagicLink, initialFormState);

  if (state.status === 'success') {
    return <FormMessage state={state} />;
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="text-sm font-medium">E-posta</span>
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder="ornek@eposta.com"
          className="mt-1 w-full rounded-xl border border-line bg-white px-4 py-3"
        />
      </label>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Gönderiliyor…">Giriş bağlantısı gönder</SubmitButton>
    </form>
  );
}
