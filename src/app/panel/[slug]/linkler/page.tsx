// src/app/panel/[slug]/linkler/page.tsx
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LinkTypeBadge, LocationLabel, StatusBadge } from '@/components/link-badge';
import { LINK_TYPES } from '@/lib/links';
import { getCommunityContext } from '../community-context';
import { CommunityHeader } from '../community-header';
import { deleteLink } from './actions';
import { AddLinkForm } from './add-link-form';

export const metadata: Metadata = { title: 'Linkler' };

export default function CommunityLinksPage({ params }: PageProps<'/panel/[slug]/linkler'>) {
  return (
    <main className="mx-auto max-w-[1400px] px-4 py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
        <LinksTab params={params} />
      </Suspense>
    </main>
  );
}

async function LinksTab({ params }: { params: PageProps<'/panel/[slug]/linkler'>['params'] }) {
  const { slug } = await params;
  const ctx = await getCommunityContext(slug, '/linkler');
  const { supabase, community, isStaff, canDelete } = ctx;

  const { data: links } = await supabase
    .from('community_links')
    .select('id, type, title, url, scope, country_code, city, lat, lng, status, review_note, created_at')
    .eq('community_id', community.id)
    .order('created_at', { ascending: false });

  const linkIds = (links ?? []).map((link) => link.id);
  const { data: clickRows } =
    isStaff && linkIds.length > 0
      ? await supabase.from('link_clicks_daily').select('link_id, clicks').in('link_id', linkIds)
      : { data: [] };

  const clicks = new Map<string, number>();
  for (const row of clickRows ?? []) {
    clicks.set(row.link_id, (clicks.get(row.link_id) ?? 0) + row.clicks);
  }

  return (
    <>
      <CommunityHeader ctx={ctx} active="linkler" />

      <div className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]">
        {isStaff ? (
          <aside className="h-fit rounded-2xl border border-line bg-white p-5">
            <h2 className="font-semibold">Link ekle</h2>
            <p className="mb-4 mt-1 text-sm text-muted">
              Telegram, WhatsApp, Slack, Facebook, Skool, YouTube, web sitesi, e-posta ve başvuru formu.
              Linkler Topluluk Kur ekibinin onayından sonra yayına girer; onaylı bir linki düzenlemek onu
              yeniden onaya gönderir.
            </p>
            <AddLinkForm slug={community.slug} />
          </aside>
        ) : null}

        <section aria-label="Topluluk linkleri">
          {(links ?? []).length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-muted">
              Henüz link yok. Topluluğunun Telegram grubunu ya da başvuru formunu ekleyerek başla.
            </p>
          ) : (
            <ul className="space-y-3">
              {(links ?? []).map((link) => (
                <li key={link.id} className="flex items-start gap-4 rounded-2xl border border-line bg-white p-4">
                  <LinkTypeBadge type={link.type} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{link.title}</span>
                      <StatusBadge status={link.status} />
                    </div>
                    <p className="truncate text-sm text-muted" title={link.url}>
                      {LINK_TYPES[link.type].label} · {link.url.replace(/^mailto:/, '')}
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
                    {link.status === 'rejected' && link.review_note ? (
                      <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                        Ret gerekçesi: {link.review_note}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2 text-right">
                    {isStaff ? <span className="text-sm font-medium">{clicks.get(link.id) ?? 0} tıklama</span> : null}
                    {canDelete ? (
                      <form action={deleteLink}>
                        <input type="hidden" name="linkId" value={link.id} />
                        <button type="submit" className="text-xs text-red-700 hover:underline">
                          Sil
                        </button>
                      </form>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
