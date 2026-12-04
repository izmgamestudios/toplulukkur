// src/app/yonetim/page.tsx
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { requireAdmin, type AdminOverview } from './admin-context';
import { AdminHeader } from './admin-nav';
import { DashboardView } from './dashboard-view';

export const metadata: Metadata = { title: 'Yönetim paneli', robots: { index: false } };

export default function AdminDashboardPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
        <Dashboard />
      </Suspense>
    </main>
  );
}

async function Dashboard() {
  const { user, supabase } = await requireAdmin('/yonetim');
  const { data, error } = await supabase.rpc('admin_overview');
  if (error) console.error('[AdminDashboard]', error.code, error.message);
  const o = (data ?? null) as AdminOverview | null;

  if (!o) {
    return (
      <>
        <AdminHeader active="genel" email={user.email} />
        <p className="mt-6 rounded-2xl bg-red-50 p-5 text-red-700">Göstergeler yüklenemedi. Migration’ların uygulandığını kontrol et.</p>
      </>
    );
  }

  return <DashboardView o={o} email={user.email} />;
}
