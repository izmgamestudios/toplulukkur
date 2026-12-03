// src/components/copy-button.tsx
'use client';

import { useState } from 'react';

export function CopyButton({ value, label = 'Kopyala' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          setCopied(false);
        }
      }}
      className="shrink-0 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold hover:bg-canvas"
    >
      <span aria-live="polite">{copied ? 'Kopyalandı ✓' : label}</span>
    </button>
  );
}
