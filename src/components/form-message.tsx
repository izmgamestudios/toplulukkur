// src/components/form-message.tsx
import type { FormState } from '@/lib/domain';

export function FormMessage({ state }: { state: FormState }) {
  if (state.status === 'idle' || !state.message) return null;

  const isError = state.status === 'error';
  return (
    <p
      role={isError ? 'alert' : 'status'}
      className={`rounded-xl px-4 py-3 text-sm ${
        isError ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'
      }`}
    >
      {state.message}
    </p>
  );
}
