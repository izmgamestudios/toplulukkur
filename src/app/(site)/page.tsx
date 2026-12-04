// src/app/(site)/page.tsx
import Link from 'next/link';
import { Suspense } from 'react';
import { HomeFeed } from '@/components/home/home-feed';
import { HomeStrips } from '@/components/home/home-strips';

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <section className="max-w-2xl">
        <h1 className="text-3xl font-bold leading-tight tracking-tight md:text-4xl">Yakınındaki toplulukları keşfet, kendininkini kur.</h1>
        <p className="mt-3 text-muted">Yerel, ulusal ve uluslararası topluluklar tek haritada. Katıl ya da ücretsiz kur.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/linkler" className="rounded-xl border-2 border-brand-600 px-5 py-2.5 font-semibold text-brand-700 hover:bg-brand-50">
            Topluluğa katıl
          </Link>
          <Link href="/panel#topluluk-kur" className="rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white hover:bg-brand-700">
            + Topluluk Kur
          </Link>
        </div>
      </section>

      <section id="kesfet" aria-label="Topluluklar" className="mt-6 scroll-mt-20">
        <Suspense fallback={<div className="h-[420px] animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
          <HomeFeed />
        </Suspense>
      </section>

      <Suspense fallback={<div className="mt-8 h-56 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
        <HomeStrips />
      </Suspense>

      <section aria-labelledby="girisim-baslik" className="mt-10 grid gap-4 rounded-3xl border border-line bg-white p-6 md:grid-cols-[1fr_auto] md:items-center md:p-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Ürün ya da hizmet mi satıyorsun?</p>
          <h2 id="girisim-baslik" className="mt-1 text-xl font-bold tracking-tight md:text-2xl">
            Girişiminin müşteri topluluğunu kur
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Satış sonrası destek, müşteri hizmetleri ve çağrı merkezinin yanına bir topluluk ekle: müşterilerin birbirine yardım
            etsin, geri bildirim tek panoda toplansın, memnun müşterilerin elçin olsun.
          </p>
        </div>
        <Link href="/girisimler" className="rounded-xl bg-ink px-5 py-3 text-center font-semibold text-white hover:bg-black">
          Nasıl çalışır →
        </Link>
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
