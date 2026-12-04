// src/app/panel/[slug]/stage-select.tsx
'use client';

import type { LifecycleStage } from '@/lib/database.types';
import { STAGE_LABELS, STAGES } from '@/lib/domain';
import { moveContactStage } from './actions';

/** Auto-submits on change; the "Taşı" button keeps it working without JavaScript. */
export function StageSelect({ contactId, stage }: { contactId: string; stage: LifecycleStage }) {
  return (
    <form action={moveContactStage} className="mt-2 flex gap-2">
      <input type="hidden" name="contactId" value={contactId} />
      <select
        name="stage"
        defaultValue={stage}
        aria-label="Aşamayı değiştir"
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="w-full rounded-lg border border-line bg-white px-2 py-1.5 text-sm"
      >
        {STAGES.map((value) => (
          <option key={value} value={value}>
            {STAGE_LABELS[value]}
          </option>
        ))}
      </select>
      <noscript>
        <button type="submit" className="rounded-lg border border-line px-2 text-sm">
          Taşı
        </button>
      </noscript>
    </form>
  );
}
