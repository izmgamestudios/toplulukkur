// src/app/yonetim/akis/post-form.tsx
'use client';

import { useActionState } from 'react';
import { FormMessage } from '@/components/form-message';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState } from '@/lib/domain';
import { createPlatformPost } from './actions';

const INPUT = 'mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm';

export function PostForm() {
  const [state, action] = useActionState(createPlatformPost, initialFormState);
  return (
    <form action={action} className="grid gap-3 md:grid-cols-2">
      <label className="block text-sm md:col-span-2">
        <span className="font-medium">Başlık</span>
        <input name="title" required minLength={2} maxLength={120} className={INPUT} />
      </label>
      <label className="block text-sm md:col-span-2">
        <span className="font-medium">Metin (isteğe bağlı)</span>
        <textarea name="body" rows={4} maxLength={2000} className={INPUT} />
      </label>
      <label className="block text-sm">
        <span className="font-medium">Görsel adresi (isteğe bağlı)</span>
        <input name="imageUrl" type="url" placeholder="https://" className={INPUT} />
      </label>
      <label className="block text-sm">
        <span className="font-medium">Bağlantı (isteğe bağlı)</span>
        <input name="linkUrl" placeholder="/sss ya da https://" className={INPUT} />
      </label>
      <label className="flex items-center gap-2 text-sm md:col-span-2">
        <input type="checkbox" name="pinned" />
        Başa sabitle
      </label>
      <div className="space-y-3 md:col-span-2">
        <FormMessage state={state} />
        <SubmitButton pendingLabel="Yayınlanıyor…">Ana sayfada yayınla</SubmitButton>
      </div>
    </form>
  );
}
