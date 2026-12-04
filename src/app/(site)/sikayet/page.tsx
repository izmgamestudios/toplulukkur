// src/app/(site)/sikayet/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { SLUG_PATTERN } from '@/lib/domain';
import { HELP_RESOURCES } from '@/lib/safety';
import { ReportForm } from './report-form';

export const metadata: Metadata = {
  title: 'Şikayet et',
  description: 'Para/bağış isteme, taciz, ırkçılık, zorbalık veya dolandırıcılığı Topluluk Kur yönetimine bildir.',
};

export default function ReportPage({ searchParams }: PageProps<'/sikayet'>) {
  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-4 py-12 md:grid-cols-[1fr_320px]">
      <section>
        <h1 className="text-3xl font-bold tracking-tight">Şikayet et</h1>
        <p className="mt-2 text-muted">
          Mağdur olmanı istemeyiz. Gördüğün sorunu bize bildir; form 7/24 açık, bildirimler doğrudan yönetim ekibine gider.
        </p>
        <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-800 md:hidden">
          Can güvenliğin tehlikedeyse hemen <a href="tel:112" className="underline">112</a>’yi ara.
        </p>
        <div className="mt-6 rounded-2xl border border-line bg-white p-6">
          <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-canvas" aria-busy="true" />}>
            <PrefilledForm searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
      <aside className="h-fit space-y-3">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm">
          <p className="font-semibold text-red-800">Acil durum mu?</p>
          <p className="mt-1 text-red-800">
            Can güvenliğin tehlikedeyse hemen{' '}
            <a href="tel:112" className="font-bold underline">
              112
            </a>
            ’yi ara.
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-4 text-sm">
          <p className="font-semibold">Resmi kanallar</p>
          <ul className="mt-2 space-y-2">
            {HELP_RESOURCES.slice(1, 6).map((r) => (
              <li key={r.name}>
                <a href={r.href} target={r.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="font-medium text-brand-700 underline">
                  {r.name}
                </a>{' '}
                <span className="text-muted">· {r.contact}</span>
              </li>
            ))}
          </ul>
          <Link href="/kurallar" className="mt-3 block text-xs text-muted underline">
            Tüm kurallar ve destek kanalları
          </Link>
        </div>
      </aside>
    </main>
  );
}

async function PrefilledForm({ searchParams }: { searchParams: PageProps<'/sikayet'>['searchParams'] }) {
  const sp = await searchParams;
  const raw = typeof sp.topluluk === 'string' ? sp.topluluk : '';
  return <ReportForm community={SLUG_PATTERN.test(raw) ? raw : ''} />;
}
