// src/app/panel/create-community-form.tsx
'use client';

import { useActionState, useState } from 'react';
import { FormMessage } from '@/components/form-message';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState, slugify } from '@/lib/domain';
import { createCommunity } from './actions';

export function CreateCommunityForm() {
  const [state, formAction] = useActionState(createCommunity, initialFormState);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);

  return (
    <form action={formAction} className="space-y-4">
      <label className="block">
        <span className="text-sm font-medium">Topluluk adı</span>
        <input
          name="name"
          required
          minLength={3}
          maxLength={80}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            if (!slugTouched) setSlug(slugify(event.target.value));
          }}
          placeholder="Sakarya Yazılım Topluluğu"
          className="mt-1 w-full rounded-xl border border-line bg-white px-4 py-3"
        />
      </label>

      <label className="block">
        <span className="text-sm font-medium">Adres</span>
        <div className="mt-1 flex items-center rounded-xl border border-line bg-white px-4">
          <span className="text-sm text-muted">/c/</span>
          <input
            name="slug"
            required
            minLength={3}
            maxLength={40}
            pattern="[a-z0-9][a-z0-9\-]{1,38}[a-z0-9]"
            value={slug}
            onChange={(event) => {
              setSlugTouched(true);
              setSlug(event.target.value.toLowerCase());
            }}
            placeholder="sakarya-yazilim"
            className="w-full bg-transparent py-3 pl-1 outline-none"
          />
        </div>
        <span className="mt-1 block text-xs text-muted">Küçük harf, rakam ve tire. Sonradan değiştirilemez.</span>
      </label>

      <label className="block">
        <span className="text-sm font-medium">Kısa açıklama (isteğe bağlı)</span>
        <textarea
          name="description"
          maxLength={500}
          rows={3}
          placeholder="Topluluğun kimler için, ne sunuyor?"
          className="mt-1 w-full rounded-xl border border-line bg-white px-4 py-3"
        />
      </label>

      <FormMessage state={state} />
      <SubmitButton pendingLabel="Oluşturuluyor…">Topluluğumu kur (+50 XP)</SubmitButton>
    </form>
  );
}
