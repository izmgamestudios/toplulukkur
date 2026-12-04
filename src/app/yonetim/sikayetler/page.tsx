// src/app/yonetim/sikayetler/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageHeader, StatRow } from '@/components/dashboard/shell';
import type { ReportStatus } from '@/lib/database.types';
import { REPORT_CATEGORY_LABEL, REPORT_STATUS_LABEL } from '@/lib/safety';
import { formatDateTime } from '@/lib/time';
import { requireAdmin } from '../admin-context';
import { updateReport } from './actions';

export const metadata: Metadata = { title: 'Şikayetler · Yönetim', robots: { index: false } };

const STATUS_TONE: Record<ReportStatus, string> = {
  open: 'bg-red-50 text-red-700',
  reviewing: 'bg-amber-100 text-amber-800',
  resolved: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-stone-100 text-muted',
};

export default function AdminReportsPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
      <Reports />
    </Suspense>
  );
}

async function Reports() {
  const { supabase } = await requireAdmin('/yonetim/sikayetler');
  const { data, error } = await supabase
    .from('reports')
    .select('*, community:communities(slug, name)')
    .order('created_at', { ascending: false })
    .limit(300);
  if (error) console.error('[AdminReports]', error.code, error.message);
  const reports = data ?? [];
  const count = (s: ReportStatus) => reports.filter((r) => r.status === s).length;

  return (
    <>
      <PageHeader title="Şikayetler" subtitle="Kullanıcı bildirimleri. Acil durum varsa bildirene resmi kanalları (112, savcılık) hatırlat." />
      <StatRow
        stats={[
          { label: 'Açık', value: count('open'), tone: 'warn' },
          { label: 'İnceleniyor', value: count('reviewing') },
          { label: 'Çözüldü', value: count('resolved') },
          { label: 'Reddedildi', value: count('rejected') },
        ]}
      />
      {reports.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-muted">Bildirim yok.</p>
      ) : (
        <ul className="space-y-3">
          {reports.map((r) => (
            <li key={r.id} className="rounded-2xl border border-line bg-white p-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`rounded px-2 py-0.5 font-semibold ${STATUS_TONE[r.status]}`}>{REPORT_STATUS_LABEL[r.status]}</span>
                <span className="rounded bg-canvas px-2 py-0.5 font-semibold">{REPORT_CATEGORY_LABEL[r.category]}</span>
                {r.community ? (
                  <Link href={`/c/${r.community.slug}`} className="font-semibold hover:underline">
                    {r.community.name}
                  </Link>
                ) : (
                  <span className="text-muted">Genel bildirim</span>
                )}
                <span className="text-muted">· {formatDateTime(r.created_at)}</span>
                {r.contact_email ? <span className="text-muted">· {r.contact_email}</span> : null}
              </div>
              <p className="mt-2 whitespace-pre-line text-sm">{r.description}</p>
              <form action={updateReport} className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input type="hidden" name="reportId" value={r.id} />
                <select name="status" defaultValue={r.status} aria-label="Durum" className="rounded-xl border border-line px-3 py-2 text-sm">
                  {(Object.keys(REPORT_STATUS_LABEL) as ReportStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {REPORT_STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>
                <input name="note" defaultValue={r.admin_note ?? ''} maxLength={2000} placeholder="Yalnızca adminlerin gördüğü not" aria-label="Admin notu" className="flex-1 rounded-xl border border-line px-3 py-2 text-sm" />
                <button type="submit" className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white">
                  Kaydet
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
