// src/app/error.tsx
'use client';

import Link from 'next/link';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Bir şeyler ters gitti</h1>
      <p className="mt-3 text-muted">
        Bu sayfa şu an yüklenemedi. Topluluk paneli kurulum aşamasındaysa birkaç dakika sonra tekrar dene. Raporlar,
        harita ve bilgi sayfaları çalışmaya devam ediyor.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <button type="button" onClick={reset} className="rounded-xl bg-brand-600 px-4 py-2.5 font-semibold text-white">
          Tekrar dene
        </button>
        <Link href="/raporlar" className="rounded-xl border border-line bg-white px-4 py-2.5 font-semibold">
          Raporlara git
        </Link>
      </div>
    </main>
  );
}
