// src/app/c/[slug]/join-form.tsx
'use client';

import { useActionState } from 'react';
import { FormMessage } from '@/components/form-message';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState } from '@/lib/domain';
import { submitJoinRequest } from './actions';

export function JoinForm({
  slug,
  communityName,
  source,
}: {
  slug: string;
  communityName: string;
  source?: string;
}) {
  const [state, formAction] = useActionState(submitJoinRequest.bind(null, slug), initialFormState);

  if (state.status === 'success') {
    return <FormMessage state={state} />;
  }

  return (
    <form action={formAction} className="space-y-4">
      {source ? <input type="hidden" name="source" value={source} /> : null}
      {/* Honeypot: hidden from humans and assistive tech */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Web sitesi
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <label className="block">
        <span className="text-sm font-medium">Ad soyad</span>
        <input
          name="fullName"
          required
          minLength={2}
          maxLength={120}
          autoComplete="name"
          className="mt-1 w-full rounded-xl border border-line bg-white px-4 py-3"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium">E-posta</span>
        <input
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          className="mt-1 w-full rounded-xl border border-line bg-white px-4 py-3"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Telefon (isteğe bağlı)</span>
        <input
          name="phone"
          type="tel"
          maxLength={32}
          autoComplete="tel"
          className="mt-1 w-full rounded-xl border border-line bg-white px-4 py-3"
        />
      </label>
      <label className="flex items-start gap-2 text-sm text-muted">
        <input type="checkbox" name="consent" required className="mt-1" />
        <span>
          Kişisel verilerimin {communityName} topluluğu tarafından iletişim ve topluluk faaliyetleri
          amacıyla işlenmesine ilişkin{' '}
          <a href="/kvkk" target="_blank" rel="noopener" className="text-brand-700 underline">
            aydınlatma metnini
          </a>{' '}
          okudum ve açık rıza veriyorum.
        </span>
      </label>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Gönderiliyor…">Topluluğa katıl</SubmitButton>
    </form>
  );
}
