// src/app/yonetim/topluluklar/communities-table.tsx
'use client';

import Link from 'next/link';
import { useDeferredValue, useMemo, useState } from 'react';
import { VerifiedBadge } from '@/components/verified-badge';
import { levelFor } from '@/lib/domain';
import { setCommunityApproval, setCommunityVerified, setCommunityVisibility } from './actions';

export type AdminCommunityRow = {
  id: string;
  slug: string;
  name: string;
  is_public: boolean;
  verified: boolean;
  is_official: boolean;
  size_tier: number | null;
  approval_status: 'pending' | 'approved' | 'rejected';
  city: string | null;
  created_at: string;
  owner_email: string | null;
  members: number;
  contacts: number;
  events: number;
  links_approved: number;
  links_pending: number;
  posts: number;
  open_reports: number;
  xp: number;
};

type Filter = 'all' | 'pending' | 'public' | 'hidden' | 'verified' | 'official' | 'reported';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Tüm topluluklar' },
  { key: 'pending', label: 'Onay bekleyen' },
  { key: 'public', label: 'Herkese açık' },
  { key: 'hidden', label: 'Gizli' },
  { key: 'verified', label: 'Onaylı' },
  { key: 'official', label: 'Resmi kayıt' },
  { key: 'reported', label: 'Açık şikayeti var' },
];

const dateFormat = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Istanbul' });
const normalise = (v: string) => v.toLocaleLowerCase('tr-TR');

/** Called only from click handlers, never during render. */
const today = () => new Date().toISOString().slice(0, 10);

function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function toCsv(rows: AdminCommunityRow[]) {
  const headers = Object.keys(rows[0] ?? {}) as (keyof AdminCommunityRow)[];
  const quote = (v: unknown) => {
    const text = String(v ?? '');
    const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  return `﻿${[headers.join(','), ...rows.map((r) => headers.map((h) => quote(r[h])).join(','))].join('\r\n')}`;
}

/** Searchable, filterable communities table with CSV/JSON export (client-side, current view). */
export function CommunitiesTable({ rows }: { rows: AdminCommunityRow[] }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const q = useDeferredValue(query);

  const visible = useMemo(() => {
    const needle = normalise(q.trim());
    return rows.filter((r) => {
      const matchesFilter =
        filter === 'all' ||
        (filter === 'pending' && r.approval_status === 'pending') ||
        (filter === 'public' && r.is_public) ||
        (filter === 'hidden' && !r.is_public) ||
        (filter === 'verified' && r.verified) ||
        (filter === 'official' && r.is_official) ||
        (filter === 'reported' && Number(r.open_reports) > 0);
      return matchesFilter && (!needle || normalise(`${r.name} ${r.slug} ${r.owner_email ?? ''}`).includes(needle));
    });
  }, [rows, filter, q]);

  return (
    <div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ara: ad, adres, kurucu e-postası…"
          aria-label="Topluluklarda ara"
          className="flex-1 rounded-xl border border-line bg-white px-4 py-2.5 text-sm"
        />
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as Filter)}
          aria-label="Filtre"
          className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm"
        >
          {FILTERS.map((f) => (
            <option key={f.key} value={f.key}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-sm">
        <span className="font-semibold">
          Dışa aktar <span className="text-xs font-normal text-muted">({visible.length} kayıt)</span>:
        </span>
        <button
          type="button"
          onClick={() => download(`topluluklar-${today()}.csv`, toCsv(visible), 'text/csv;charset=utf-8')}
          className="rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white"
        >
          CSV
        </button>
        <button
          type="button"
          onClick={() => download(`topluluklar-${today()}.json`, JSON.stringify(visible, null, 2), 'application/json')}
          className="rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white"
        >
          JSON
        </button>
        <button
          type="button"
          onClick={() => navigator.clipboard?.writeText(visible.map((r) => `${r.name}\t${r.slug}\t${r.owner_email ?? ''}`).join('\n'))}
          className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-white"
        >
          Panoya kopyala
        </button>
      </div>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[1000px] text-left text-sm">
          <thead className="border-b border-line bg-canvas text-xs text-muted">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Topluluk</th>
              <th scope="col" className="px-4 py-3 font-medium">Kurucu</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Kişi</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Etkinlik</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">İçerik</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Link</th>
              <th scope="col" className="px-3 py-3 font-medium">Seviye</th>
              <th scope="col" className="px-4 py-3 font-medium">Durum</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-muted">
                  Kayıt bulunamadı.
                </td>
              </tr>
            ) : (
              visible.map((r) => (
                <tr key={r.id} className="border-b border-line align-top last:border-0">
                  <th scope="row" className="px-4 py-3 font-normal">
                    <span className="flex items-center gap-1.5">
                      <Link href={`/c/${r.slug}`} className="font-semibold hover:text-brand-700 hover:underline">
                        {r.name}
                      </Link>
                      {r.verified ? <VerifiedBadge size="sm" /> : null}
                    </span>
                    <span className="block text-xs text-muted">
                      /c/{r.slug} · {dateFormat.format(new Date(r.created_at))}
                      {r.city ? ` · ${r.city}` : ''}
                      {r.size_tier ? ` · ${r.size_tier} kişilik` : ''}
                      {r.is_official ? ' · Resmi kayıt' : ''}
                    </span>
                    {r.approval_status === 'pending' ? (
                      <span className="mt-1 inline-block rounded bg-amber-100 px-1.5 text-xs font-semibold text-amber-800">Onay bekliyor</span>
                    ) : r.approval_status === 'rejected' ? (
                      <span className="mt-1 inline-block rounded bg-stone-100 px-1.5 text-xs font-semibold text-muted">Reddedildi</span>
                    ) : null}
                    {Number(r.open_reports) > 0 ? (
                      <Link href="/yonetim/sikayetler" className="mt-1 inline-block rounded bg-red-50 px-1.5 text-xs font-semibold text-red-700">
                        {r.open_reports} açık şikayet
                      </Link>
                    ) : null}
                  </th>
                  <td className="px-4 py-3 text-muted">{r.owner_email ?? '—'}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{r.contacts}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{r.events}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{r.posts}</td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {r.links_approved}
                    {Number(r.links_pending) > 0 ? (
                      <Link href="/yonetim/linkler" className="ml-1 rounded bg-amber-100 px-1.5 text-xs font-semibold text-amber-800">
                        +{r.links_pending}
                      </Link>
                    ) : null}
                  </td>
                  <td className="px-3 py-3">{levelFor(Number(r.xp)).name}</td>
                  <td className="space-y-1 px-4 py-3">
                    {r.approval_status !== 'approved' ? (
                      <div className="space-y-1 rounded-lg bg-amber-50 p-2">
                        <form action={setCommunityApproval}>
                          <input type="hidden" name="communityId" value={r.id} />
                          <input type="hidden" name="status" value="approved" />
                          <button type="submit" className="w-full rounded-md bg-emerald-600 px-2 py-1 text-xs font-semibold text-white">
                            Onayla ve yayınla
                          </button>
                        </form>
                        {r.approval_status === 'pending' ? (
                          <details>
                            <summary className="cursor-pointer text-xs text-red-700">Reddet</summary>
                            <form action={setCommunityApproval} className="mt-1 space-y-1">
                              <input type="hidden" name="communityId" value={r.id} />
                              <input type="hidden" name="status" value="rejected" />
                              <input name="reason" maxLength={500} placeholder="Gerekçe (kurucu görür)" aria-label="Ret gerekçesi" className="w-full rounded border border-line px-2 py-1 text-xs" />
                              <button type="submit" className="w-full rounded-md border border-red-200 px-2 py-1 text-xs font-semibold text-red-700">
                                Reddet
                              </button>
                            </form>
                          </details>
                        ) : null}
                      </div>
                    ) : null}
                    {r.approval_status === 'approved' ? (
                    <form action={setCommunityVisibility} className="flex items-center gap-2">
                      <input type="hidden" name="communityId" value={r.id} />
                      <input type="hidden" name="value" value={r.is_public ? 'false' : 'true'} />
                      <span className={`rounded px-2 py-0.5 text-xs ${r.is_public ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-muted'}`}>
                        {r.is_public ? 'Açık' : 'Gizli'}
                      </span>
                      <button type="submit" className="text-xs font-semibold text-brand-700 hover:underline">
                        {r.is_public ? 'Gizle' : 'Yayınla'}
                      </button>
                    </form>
                    ) : null}
                    <form action={setCommunityVerified} className="flex items-center gap-2">
                      <input type="hidden" name="communityId" value={r.id} />
                      <input type="hidden" name="value" value={r.verified ? 'false' : 'true'} />
                      <button type="submit" className="text-xs font-semibold text-brand-700 hover:underline">
                        {r.verified ? 'Onay rozetini kaldır' : 'Onaylı rozet ver'}
                      </button>
                    </form>
                    <Link href={`/panel/${r.slug}`} className="block text-xs text-muted hover:text-ink hover:underline">
                      Topluluk panelini aç
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
