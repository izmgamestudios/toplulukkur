// src/app/panel/[slug]/etkinlikler/create-event-form.tsx
'use client';

import { useActionState, useEffect, useRef } from 'react';
import { FormMessage } from '@/components/form-message';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState } from '@/lib/domain';
import { createEvent } from './actions';

const inputClass = 'mt-1 w-full rounded-xl border border-line bg-white px-3 py-2.5';

export function CreateEventForm({ slug }: { slug: string }) {
  const [state, formAction] = useActionState(createEvent.bind(null, slug), initialFormState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === 'success') formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      <label className="block">
        <span className="text-sm font-medium">Başlık</span>
        <input name="title" required minLength={3} maxLength={120} placeholder="Haftalık sohbet buluşması" className={inputClass} />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Tarih ve saat (TSİ)</span>
        <input name="startsAt" type="datetime-local" required className={inputClass} />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Biçim</span>
        <select name="mode" defaultValue="online" className={inputClass}>
          <option value="online">Çevrim içi</option>
          <option value="offline">Yüz yüze</option>
          <option value="hybrid">Hibrit</option>
        </select>
      </label>
      <label className="block">
        <span className="text-sm font-medium">Konum / bağlantı notu</span>
        <input name="location" maxLength={200} placeholder="Sakarya Kent Parkı ya da Meet" className={inputClass} />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Açıklama</span>
        <textarea name="description" rows={3} maxLength={1000} className={inputClass} />
      </label>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Ekleniyor…">Etkinlik ekle (+20 XP)</SubmitButton>
    </form>
  );
}
