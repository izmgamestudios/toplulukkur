// src/app/yonetim/linkler/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { LinkTypeBadge, LocationLabel, StatusBadge } from '@/components/link-badge';
import { requireUser } from '@/lib/auth';
import type { LinkStatus } from '@/lib/database.types';
import { LINK_TYPES, STATUS_LABELS } from '@/lib/links';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { reviewLink } from './actions';

export const metadata: Metadata = { title: 'Link onayları', robots: { index: false } };

const STATUSES: LinkStatus[] = ['pending', 'approved', 'rejected'];

export default function AdminLinksPage({ searchParams }: PageProps<'/yonetim/linkler'>) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
        <AdminLinks searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function AdminLinks({ searchParams }: { searchParams: PageProps<'/yonetim/linkler'>['searchParams'] }) {
  await requireUser('/yonetim/linkler');
  const supabase = await createSupabaseServerClient();

  const { data: isAdmin } = await supabase.rpc('is_platform_admin');
  // Hide the page entirely from non-admins.
  if (!isAdmin) notFound();

  const params = await searchParams;
  const rawStatus = Array.isArray(params.durum) ? params.durum[0] : params.durum;
  const status: LinkStatus = STATUSES.includes(rawStatus as LinkStatus) ? (rawStatus as LinkStatus) : 'pending';

  const { data: links, error } = await supabase
    .from('community_links')
    .select('id, type, title, url, scope, country_code, city, lat, lng, status, review_note, created_at, updated_at, communities(name, slug)')
    .eq('status', status)
    .order('updated_at', { ascending: true })
    .limit(200);

  if (error) console.error('[AdminLinks]', error.code, error.message);

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Link onayları</h1>
      <p className="mt-1 text-muted">
        Her linki açıp kontrol et: platform doğru mu, davet geçerli mi, içerik topluluk kurallarına uygun mu?
      </p>

      <nav aria-label="Durum" className="mt-6 flex gap-1 border-b border-line">
        {STATUSES.map((value) => (
          <Link
            key={value}
            href={`/yonetim/linkler?durum=${value}`}
            aria-current={value === status ? 'page' : undefined}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium ${
              value === status ? 'border-brand-600' : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {STATUS_LABELS[value]}
          </Link>
        ))}
      </nav>

      {(links ?? []).length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-line bg-white p-8 text-center text-muted">
          Bu durumda link yok.
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {(links ?? []).map((link) => (
            <li key={link.id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex items-start gap-4">
                <LinkTypeBadge type={link.type} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{link.title}</span>
                    <StatusBadge status={link.status} />
                  </div>
                  <p className="text-sm text-muted">
                    {LINK_TYPES[link.type].label}
                    {link.communities ? (
                      <>
                        {' · '}
                        <Link href={`/c/${link.communities.slug}`} className="underline">
                          {link.communities.name}
                        </Link>
                      </>
                    ) : null}
                  </p>
                  <LocationLabel scope={link.scope} countryCode={link.country_code} city={link.city} />
                  {link.lat !== null && link.lng !== null ? (
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${link.lat}&mlon=${link.lng}#map=16/${link.lat}/${link.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 text-xs text-brand-700 underline"
                    >
                      Haritada konum ↗
                    </a>
                  ) : null}
                  {/* Raw URL shown as text for inspection; opened only deliberately, without referrer. */}
                  <p className="mt-2 break-all rounded-lg bg-canvas px-3 py-2 font-mono text-xs">{link.url}</p>
                  {link.type !== 'email' ? (
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="mt-1 inline-block text-xs text-brand-700 underline"
                    >
                      Yeni sekmede kontrol et ↗
                    </a>
                  ) : null}
                  {link.review_note ? <p className="mt-2 text-sm text-muted">Not: {link.review_note}</p> : null}
                </div>
              </div>

              <form action={reviewLink} className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input type="hidden" name="linkId" value={link.id} />
                <input
                  name="note"
                  maxLength={300}
                  placeholder="Not (reddederken gerekçe yaz)"
                  aria-label="Not"
                  className="flex-1 rounded-xl border border-line px-3 py-2 text-sm"
                />
                {link.status !== 'approved' ? (
                  <button
                    type="submit"
                    name="decision"
                    value="approved"
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    Onayla
                  </button>
                ) : null}
                {link.status !== 'rejected' ? (
                  <button
                    type="submit"
                    name="decision"
                    value="rejected"
                    className="rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
                  >
                    {link.status === 'approved' ? 'Yayından kaldır' : 'Reddet'}
                  </button>
                ) : null}
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
