// src/app/yonetim/topluluklar/page.tsx
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader, StatRow } from '@/components/dashboard/shell';
import { requireAdmin } from '../admin-context';
import { CommunitiesTable, type AdminCommunityRow } from './communities-table';
import { ListingForm } from './listing-form';

export const metadata: Metadata = { title: 'Topluluklar · Yönetim', robots: { index: false } };

export default function AdminCommunitiesPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
      <Communities />
    </Suspense>
  );
}

async function Communities() {
  const { supabase } = await requireAdmin('/yonetim/topluluklar');
  const { data, error } = await supabase.rpc('admin_communities', { p_limit: 1000 });
  if (error) console.error('[AdminCommunities]', error.code, error.message);
  const rows = (data ?? []) as AdminCommunityRow[];

  const count = (fn: (r: AdminCommunityRow) => boolean) => rows.filter(fn).length;

  return (
    <>
      <PageHeader title="Topluluklar" subtitle="Topluluk ve resmi kurum kayıtlarını yönet: görünürlük, onaylı rozet, şikayetler." />
      <StatRow
        stats={[
          { label: 'Toplam topluluk', value: rows.length },
          { label: 'Onay bekleyen', value: count((r) => r.approval_status === 'pending'), tone: 'warn' },
          { label: 'Herkese açık', value: count((r) => r.is_public) },
          { label: 'Onaylı rozet', value: count((r) => r.verified) },
          { label: 'Resmi kayıt', value: count((r) => r.is_official) },
          { label: 'Açık şikayet', value: rows.reduce((s, r) => s + Number(r.open_reports), 0), href: '/yonetim/sikayetler', tone: 'warn' },
        ]}
      />

      <section aria-labelledby="listing-title" className="mb-6 rounded-2xl border border-line bg-white p-4">
        <h2 id="listing-title" className="mb-2 text-sm font-semibold">
          Mevcut resmi topluluk ekle
        </h2>
        <p className="mb-3 text-xs text-muted">
          Dernek, vakıf, platform gibi var olan bir kurumu onaylı kayıt olarak açar; ardından web sitesi, e-posta, telefon,
          sosyal medya ve başvuru linklerini eklersin.
        </p>
        <ListingForm />
      </section>

      <CommunitiesTable rows={rows} />
    </>
  );
}
