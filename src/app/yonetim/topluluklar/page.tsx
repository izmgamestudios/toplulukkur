// src/app/yonetim/topluluklar/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { levelFor } from '@/lib/domain';
import { formatNumber } from '@/lib/stk-report';
import { requireAdmin } from '../admin-context';
import { AdminHeader } from '../admin-nav';
import { setCommunityVisibility } from './actions';

export const metadata: Metadata = { title: 'Topluluklar · Yönetim', robots: { index: false } };

const dateFormat = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Istanbul' });

export default function AdminCommunitiesPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
        <Communities />
      </Suspense>
    </main>
  );
}

async function Communities() {
  const { user, supabase } = await requireAdmin('/yonetim/topluluklar');
  const { data, error } = await supabase.rpc('admin_communities', { p_limit: 500 });
  if (error) console.error('[AdminCommunities]', error.code, error.message);
  const rows = data ?? [];
  const pending = rows.reduce((sum, r) => sum + Number(r.links_pending), 0);

  return (
    <>
      <AdminHeader active="topluluklar" email={user.email} pending={pending} />

      {rows.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-line bg-white p-8 text-center text-muted">Henüz topluluk yok.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[920px] text-left text-sm">
            <caption className="sr-only">Tüm topluluklar</caption>
            <thead className="border-b border-line text-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Topluluk</th>
                <th scope="col" className="px-4 py-3 font-medium">Kurucu</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Kişi</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Etkinlik</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Link</th>
                <th scope="col" className="px-4 py-3 font-medium">Seviye</th>
                <th scope="col" className="px-4 py-3 font-medium">Durum</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const level = levelFor(Number(r.xp));
                return (
                  <tr key={r.id} className="border-b border-line align-top last:border-0">
                    <th scope="row" className="px-4 py-3 font-normal">
                      <Link href={`/c/${r.slug}`} className="font-semibold hover:text-brand-700 hover:underline">
                        {r.name}
                      </Link>
                      <span className="block text-xs text-muted">
                        /c/{r.slug} · {dateFormat.format(new Date(r.created_at))} · {formatNumber(Number(r.members))} hesap
                      </span>
                    </th>
                    <td className="px-4 py-3 text-muted">{r.owner_email ?? '—'}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatNumber(Number(r.contacts))}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatNumber(Number(r.events))}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatNumber(Number(r.links_approved))}
                      {Number(r.links_pending) > 0 ? (
                        <Link href="/yonetim/linkler" className="ml-1 rounded bg-amber-100 px-1.5 text-xs font-semibold text-amber-800">
                          +{r.links_pending}
                        </Link>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      {level.name} <span className="text-xs text-muted">({formatNumber(level.xp)} XP)</span>
                    </td>
                    <td className="px-4 py-3">
                      <form action={setCommunityVisibility} className="flex items-center gap-2">
                        <input type="hidden" name="communityId" value={r.id} />
                        <input type="hidden" name="makePublic" value={r.is_public ? 'false' : 'true'} />
                        <span
                          className={`rounded px-2 py-0.5 text-xs font-medium ${
                            r.is_public ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-muted'
                          }`}
                        >
                          {r.is_public ? 'Herkese açık' : 'Gizli'}
                        </span>
                        <button type="submit" className="text-xs font-semibold text-brand-700 hover:underline">
                          {r.is_public ? 'Gizle' : 'Yayınla'}
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-muted">
        Gizlenen topluluğun katılım sayfası, QR kodu ve onaylı linkleri ziyaretçilere kapanır; kurucu kendi panelini
        kullanmaya devam eder.
      </p>
    </>
  );
}
