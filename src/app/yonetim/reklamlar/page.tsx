// src/app/yonetim/reklamlar/page.tsx
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/dashboard/shell';
import { AD_LABELS, AD_SLOTS } from '@/lib/ads';
import type { AdRow } from '@/lib/database.types';
import { requireAdmin } from '../admin-context';
import { deleteAd, toggleAd } from './actions';
import { AdForm } from './ad-form';

export const metadata: Metadata = { title: 'Sponsor alanları · Yönetim', robots: { index: false } };

export default function AdminAdsPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
      <Ads />
    </Suspense>
  );
}

const fmt = (v: string) =>
  new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Istanbul' }).format(new Date(v));

/** Read after the awaited query, i.e. at request time (not during prerender). */
const currentTime = () => Date.now();

function state(ad: AdRow, now: number): { text: string; tone: string } {
  if (!ad.is_active) return { text: 'Kapalı', tone: 'bg-canvas text-muted' };
  if (Date.parse(ad.starts_at) > now) return { text: 'Planlı', tone: 'bg-amber-50 text-amber-800' };
  if (ad.ends_at && Date.parse(ad.ends_at) <= now) return { text: 'Süresi doldu', tone: 'bg-canvas text-muted' };
  return { text: 'Yayında', tone: 'bg-emerald-50 text-emerald-800' };
}

async function Ads() {
  const { supabase } = await requireAdmin('/yonetim/reklamlar');
  const { data, error } = await supabase.from('ads').select('*').order('slot').order('sort_order').order('created_at', { ascending: false });
  if (error) console.error('[AdminAds]', error.code, error.message);
  const rows = (data ?? []) as AdRow[];
  const now = currentTime();
  const slotLabel = (id: string) => AD_SLOTS.find((s) => s.id === id)?.label ?? id;

  return (
    <>
      <PageHeader
        title="Sponsor alanları"
        subtitle="Sitedeki sabit konumlara sponsor ve destekçi kartları yerleştir. Her kart ziyaretçiye “Sponsor” ya da “Destekçi” etiketiyle gösterilir."
      />

      <section className="mb-6 rounded-2xl border border-line bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold">Yeni sponsor alanı</h2>
        <AdForm />
      </section>

      <section className="mb-6 rounded-2xl border border-line bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold">Konumlar nerede görünür?</h2>
        <ul className="grid gap-x-6 gap-y-1 text-sm md:grid-cols-2">
          {AD_SLOTS.map((s) => (
            <li key={s.id}>
              <strong>{s.label}:</strong> <span className="text-muted">{s.where}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Konum</th>
              <th className="px-4 py-3 font-medium">Başlık</th>
              <th className="px-4 py-3 font-medium">Etiket</th>
              <th className="px-4 py-3 font-medium">Süre</th>
              <th className="px-4 py-3 font-medium">Durum</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map((ad) => {
              const st = state(ad, now);
              return (
                <tr key={ad.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">{slotLabel(ad.slot)}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{ad.title}</div>
                    <div className="max-w-xs truncate text-xs text-muted">{ad.target_url}</div>
                  </td>
                  <td className="px-4 py-3">{AD_LABELS[ad.label]}</td>
                  <td className="px-4 py-3 text-xs">
                    {fmt(ad.starts_at)}
                    <br />
                    {ad.ends_at ? fmt(ad.ends_at) : 'Süresiz'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${st.tone}`}>{st.text}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <form action={toggleAd}>
                        <input type="hidden" name="id" value={ad.id} />
                        <input type="hidden" name="active" value={ad.is_active ? 'false' : 'true'} />
                        <button type="submit" className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold hover:bg-canvas">
                          {ad.is_active ? 'Kapat' : 'Aç'}
                        </button>
                      </form>
                      <form action={deleteAd}>
                        <input type="hidden" name="id" value={ad.id} />
                        <button type="submit" className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50">
                          Sil
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted">
                  Henüz sponsor alanı yok. Boş konumlar sitede hiçbir şey göstermez.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
