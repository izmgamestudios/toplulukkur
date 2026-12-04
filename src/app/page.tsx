// src/app/page.tsx
import Link from 'next/link';
import { Suspense } from 'react';
import { HomeFeed } from '@/components/home/home-feed';

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <section className="max-w-2xl">
        <h1 className="text-3xl font-bold leading-tight tracking-tight md:text-4xl">Yakınındaki toplulukları keşfet, kendininkini kur.</h1>
        <p className="mt-3 text-muted">Yerel, ulusal ve uluslararası topluluklar tek haritada. Katıl ya da ücretsiz kur.</p>
      </section>

      <section id="kesfet" aria-label="Topluluklar" className="mt-6 scroll-mt-20">
        <Suspense fallback={<div className="h-[420px] animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
          <HomeFeed />
        </Suspense>
      </section>

      <Link
        href="/raporlar"
        className="mt-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-ink px-5 py-4 text-white hover:bg-black"
      >
        <span>
          <strong>103.299</strong> faal dernek, <strong>6.839</strong> vakıf: Türkiye sivil toplum raporu
        </span>
        <span className="font-semibold">Raporu gör →</span>
      </Link>
    </main>
  );
}
