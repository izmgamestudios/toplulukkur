// src/components/ads/ad-popup.tsx
'use client';

import { useEffect, useState } from 'react';
import { AD_LABELS } from '@/lib/ads';
import type { AdRow } from '@/lib/database.types';

const KEY = 'tk-ad-popup-seen';

/** Shown once per browser session, never over the first paint, always dismissible. */
export function AdPopup({ ad }: { ad: AdRow }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === ad.id;
    } catch {
      seen = false;
    }
    if (seen) return;
    const timer = window.setTimeout(() => setOpen(true), 6000);
    return () => window.clearTimeout(timer);
  }, [ad.id]);

  function close() {
    setOpen(false);
    try {
      sessionStorage.setItem(KEY, ad.id);
    } catch {
      // Storage unavailable: the popup simply may show again in this session.
    }
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label={`${AD_LABELS[ad.label]}: ${ad.title}`}
      className="fixed inset-x-3 bottom-24 z-50 mx-auto max-w-sm rounded-2xl border border-line bg-white p-4 shadow-xl md:bottom-6 md:left-6 md:right-auto md:mx-0"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="rounded-full bg-canvas px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted">
          {AD_LABELS[ad.label]}
        </span>
        <button type="button" onClick={close} aria-label="Kapat" className="rounded-lg px-2 py-1 text-muted hover:bg-canvas">
          ✕
        </button>
      </div>
      {ad.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element -- admin-provided https image
        <img src={ad.image_url} alt="" referrerPolicy="no-referrer" className="mb-3 aspect-[16/9] w-full rounded-xl object-cover" />
      ) : null}
      <p className="font-semibold">{ad.title}</p>
      {ad.body ? <p className="mt-1 text-sm text-muted">{ad.body}</p> : null}
      <a
        href={ad.target_url}
        target="_blank"
        rel="sponsored noopener noreferrer"
        onClick={close}
        className="mt-3 block rounded-xl bg-brand-600 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand-700"
      >
        İncele
      </a>
    </div>
  );
}
