// src/app/yonetim/reklamlar/ad-form.tsx
'use client';

import { useActionState } from 'react';
import { FormMessage } from '@/components/form-message';
import { SubmitButton } from '@/components/submit-button';
import { AD_SLOTS } from '@/lib/ads';
import { initialFormState } from '@/lib/domain';
import { createAd } from './actions';

const INPUT = 'mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm';

export function AdForm() {
  const [state, action] = useActionState(createAd, initialFormState);
  return (
    <form action={action} className="grid gap-3 md:grid-cols-2">
      <label className="block text-sm">
        <span className="font-medium">Konum</span>
        <select name="slot" required defaultValue="" className={INPUT}>
          <option value="" disabled>
            — Seçiniz —
          </option>
          {AD_SLOTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        <span className="font-medium">Etiket</span>
        <select name="label" defaultValue="sponsor" className={INPUT}>
          <option value="sponsor">Sponsor</option>
          <option value="destekci">Destekçi</option>
        </select>
      </label>
      <label className="block text-sm">
        <span className="font-medium">Başlık</span>
        <input name="title" required minLength={2} maxLength={80} className={INPUT} />
      </label>
      <label className="block text-sm">
        <span className="font-medium">Bağlantı adresi</span>
        <input name="targetUrl" type="url" required placeholder="https://" className={INPUT} />
      </label>
      <label className="block text-sm md:col-span-2">
        <span className="font-medium">Kısa açıklama (isteğe bağlı)</span>
        <input name="body" maxLength={200} className={INPUT} />
      </label>
      <label className="block text-sm md:col-span-2">
        <span className="font-medium">Görsel adresi (isteğe bağlı)</span>
        <input name="imageUrl" type="url" placeholder="https://" className={INPUT} />
      </label>
      <label className="block text-sm">
        <span className="font-medium">Başlangıç (Türkiye saati, boşsa hemen)</span>
        <input name="startsAt" type="datetime-local" className={INPUT} />
      </label>
      <label className="block text-sm">
        <span className="font-medium">Bitiş (boşsa süresiz)</span>
        <input name="endsAt" type="datetime-local" className={INPUT} />
      </label>
      <div className="space-y-3 md:col-span-2">
        <FormMessage state={state} />
        <SubmitButton pendingLabel="Ekleniyor…">Sponsor alanı ekle</SubmitButton>
      </div>
    </form>
  );
}
