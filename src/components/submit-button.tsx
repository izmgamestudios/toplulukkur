// src/components/submit-button.tsx
'use client';

import type { ReactNode } from 'react';
import { useFormStatus } from 'react-dom';

export function SubmitButton({
  children,
  pendingLabel,
  variant = 'primary',
}: {
  children: ReactNode;
  pendingLabel?: string;
  variant?: 'primary' | 'secondary';
}) {
  const { pending } = useFormStatus();

  const styles =
    variant === 'primary'
      ? 'bg-brand-600 text-white hover:bg-brand-700'
      : 'border border-line bg-white hover:bg-canvas';

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={`w-full rounded-xl px-4 py-3 font-semibold transition disabled:opacity-60 ${styles}`}
    >
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
