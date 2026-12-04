// src/app/yonetim/topluluklar/listing-form.tsx
'use client';

import { useActionState, useState } from 'react';
import { FormMessage } from '@/components/form-message';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState, slugify } from '@/lib/domain';
import { createListing } from './actions';

/** Admin adds an existing official community; then adds its website, e-mail, phone and social links. */
export function ListingForm() {
  const [state, formAction] = useActionState(createListing, initialFormState);
  const [slug, setSlug] = useState('');
  const input = 'w-full rounded-xl border border-line bg-white px-3 py-2 text-sm';
  return (
    <form action={formAction} className="grid gap-2 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-start">
      <input name="name" required minLength={3} maxLength={80} placeholder="Kurum adı (ör. TEGV)" aria-label="Kurum adı" className={input} onChange={(e) => setSlug(slugify(e.target.value))} />
      <input name="slug" required value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} placeholder="adres" aria-label="Adres" className={input} />
      <input name="description" maxLength={500} placeholder="Kısa açıklama" aria-label="Açıklama" className={input} />
      <div className="sm:w-40">
        <SubmitButton pendingLabel="Ekleniyor…">Resmi kayıt ekle</SubmitButton>
      </div>
      <div className="sm:col-span-4">
        <FormMessage state={state} />
      </div>
    </form>
  );
}
