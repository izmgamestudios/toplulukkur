// src/app/yonetim/uyeler/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageHeader } from '@/components/dashboard/shell';
import type { AdminMemberRow } from '@/lib/database.types';
import { requireAdmin } from '../admin-context';

export const metadata: Metadata = { title: 'Üyeler ve roller · Yönetim', robots: { index: false } };

const PAGE_SIZE = 50;

export default function AdminMembersPage({ searchParams }: PageProps<'/yonetim/uyeler'>) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
      <Members searchParams={searchParams} />
    </Suspense>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeZone: 'Europe/Istanbul' }).format(new Date(value));
}

async function Members({ searchParams }: { searchParams: PageProps<'/yonetim/uyeler'>['searchParams'] }) {
  const params = await searchParams;
  const q = typeof params.q === 'string' ? params.q.trim().slice(0, 80) : '';
  const page = Math.max(1, Number.parseInt(typeof params.sayfa === 'string' ? params.sayfa : '1', 10) || 1);

  const { supabase } = await requireAdmin('/yonetim/uyeler');
  const { data, error } = await supabase.rpc('admin_members', {
    p_search: q || null,
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
  });
  if (error) console.error('[AdminMembers]', error.code, error.message);
  const rows = (data ?? []) as AdminMemberRow[];
  const total = rows[0] ? Number(rows[0].total_count) : 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageHref = (n: number) => `/yonetim/uyeler?${new URLSearchParams({ ...(q ? { q } : {}), sayfa: String(n) })}`;

  return (
    <>
      <PageHeader title="Üyeler ve roller" subtitle="Üyeleri ara, bilgilerini düzenle, askıya al, platform ve topluluk rollerini yönet." />

      <form className="mb-4 flex gap-2" action="/yonetim/uyeler">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="E-posta, kullanıcı adı ya da ad ara"
          aria-label="Üye ara"
          className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm"
        />
        <button type="submit" className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
          Ara
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Üye</th>
              <th className="px-4 py-3 font-medium">Kullanıcı adı</th>
              <th className="px-4 py-3 font-medium">Rol</th>
              <th className="px-4 py-3 font-medium">Topluluk</th>
              <th className="px-4 py-3 font-medium">Kayıt</th>
              <th className="px-4 py-3 font-medium">Durum</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.user_id} className="border-b border-line last:border-0">
                <td className="px-4 py-3">
                  <div className="font-medium">{m.display_name ?? '—'}</div>
                  <div className="text-xs text-muted">{m.email}</div>
                </td>
                <td className="px-4 py-3">{m.username ? `@${m.username}` : '—'}</td>
                <td className="px-4 py-3">
                  {m.is_admin ? (
                    <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">Platform admini</span>
                  ) : m.owned_communities > 0 ? (
                    'Topluluk kurucusu'
                  ) : (
                    'Üye'
                  )}
                </td>
                <td className="px-4 py-3">
                  {m.memberships} üyelik{m.owned_communities > 0 ? ` · ${m.owned_communities} kurucu` : ''}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">{formatDate(m.created_at)}</td>
                <td className="px-4 py-3">
                  {m.suspended_at ? (
                    <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">Askıda</span>
                  ) : (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">Etkin</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/yonetim/uyeler/${m.user_id}`} className="font-semibold text-brand-700 underline">
                    Yönet
                  </Link>
                </td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted">
                  {q ? 'Aramayla eşleşen üye yok.' : 'Henüz üye yok.'}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <nav aria-label="Sayfalar" className="mt-4 flex items-center justify-between text-sm">
        <span className="text-muted">
          {total} üye · sayfa {page}/{pages}
        </span>
        <span className="flex gap-2">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className="rounded-lg border border-line bg-white px-3 py-1.5">
              Önceki
            </Link>
          ) : null}
          {page < pages ? (
            <Link href={pageHref(page + 1)} className="rounded-lg border border-line bg-white px-3 py-1.5">
              Sonraki
            </Link>
          ) : null}
        </span>
      </nav>
    </>
  );
}
