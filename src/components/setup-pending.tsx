// src/components/setup-pending.tsx
import Link from 'next/link';

/** Shown where live data would be while the database is not connected yet (fresh deploy). */
export function SetupPending({ what }: { what: string }) {
  return (
    <div role="status" className="rounded-2xl border border-dashed border-line bg-white p-8 text-center">
      <p className="font-semibold">{what} çok yakında</p>
      <p className="mt-1 text-sm text-muted">
        Topluluk veritabanı kuruluyor. Bu sırada{' '}
        <Link href="/raporlar" className="text-brand-700 underline">
          Türkiye sivil toplum raporuna
        </Link>{' '}
        göz atabilirsin.
      </p>
    </div>
  );
}
