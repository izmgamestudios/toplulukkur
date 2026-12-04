// src/app/panel/[slug]/add-contact-form.tsx
'use client';

import { useActionState, useEffect, useRef } from 'react';
import { FormMessage } from '@/components/form-message';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState, STAGE_LABELS, STAGES } from '@/lib/domain';
import { addContact } from './actions';

export function AddContactForm({ slug }: { slug: string }) {
  const [state, formAction] = useActionState(addContact.bind(null, slug), initialFormState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === 'success') formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      <input
        name="fullName"
        required
        minLength={2}
        maxLength={120}
        placeholder="Ad soyad"
        aria-label="Ad soyad"
        className="w-full rounded-xl border border-line bg-white px-3 py-2.5"
      />
      <input
        name="email"
        type="email"
        maxLength={254}
        placeholder="E-posta (isteğe bağlı)"
        aria-label="E-posta"
        className="w-full rounded-xl border border-line bg-white px-3 py-2.5"
      />
      <input
        name="phone"
        type="tel"
        maxLength={32}
        placeholder="Telefon (isteğe bağlı)"
        aria-label="Telefon"
        className="w-full rounded-xl border border-line bg-white px-3 py-2.5"
      />
      <select
        name="stage"
        defaultValue="lead"
        aria-label="Aşama"
        className="w-full rounded-xl border border-line bg-white px-3 py-2.5"
      >
        {STAGES.map((stage) => (
          <option key={stage} value={stage}>
            {STAGE_LABELS[stage]}
          </option>
        ))}
      </select>
      <label className="flex items-start gap-2 text-sm text-muted">
        <input type="checkbox" name="consent" className="mt-1" />
        Bu kişiden iletişim izni (KVKK açık rıza) aldım.
      </label>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Ekleniyor…">Kişi ekle (+5 XP)</SubmitButton>
    </form>
  );
}
