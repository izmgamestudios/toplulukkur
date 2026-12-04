// src/app/(site)/sikayet/report-form.tsx
'use client';

import { useActionState } from 'react';
import { FormMessage } from '@/components/form-message';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState } from '@/lib/domain';
import { REPORT_CATEGORIES } from '@/lib/safety';
import { submitReport } from './actions';

export function ReportForm({ community }: { community: string }) {
  const [state, formAction] = useActionState(submitReport, initialFormState);
  const input = 'mt-1 w-full rounded-xl border border-line bg-white px-4 py-3';

  if (state.status === 'success') return <FormMessage state={state} />;

  return (
    <form action={formAction} className="space-y-4">
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Web sitesi <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <fieldset>
        <legend className="text-sm font-medium">Ne oldu?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {REPORT_CATEGORIES.map((c) => (
            <label key={c.value} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50">
              <input type="radio" name="category" value={c.value} required />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="text-sm font-medium">Topluluk adresi (biliyorsan)</span>
        <input name="community" defaultValue={community} placeholder="ornek-topluluk ya da toplulukkur.ortakofis.org/c/…" className={input} />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Açıklama</span>
        <textarea name="description" required minLength={10} maxLength={4000} rows={6} placeholder="Ne zaman, nerede, kim, nasıl? Kişisel verileri yalnızca gerekiyorsa paylaş." className={input} />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Sana ulaşabileceğimiz e-posta (isteğe bağlı)</span>
        <input name="email" type="email" maxLength={254} autoComplete="email" className={input} />
        <span className="mt-1 block text-xs text-muted">Boş bırakırsan bildirim anonim kalır; geri dönüş yapamayız.</span>
      </label>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Gönderiliyor…">Bildirimi gönder</SubmitButton>
    </form>
  );
}
