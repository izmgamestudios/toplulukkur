// src/app/yonetim/akis/page.tsx
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/dashboard/shell';
import type { PlatformPostRow } from '@/lib/database.types';
import { requireAdmin } from '../admin-context';
import { deletePlatformPost, updatePlatformPost } from './actions';
import { PostForm } from './post-form';

export const metadata: Metadata = { title: 'Akış gönderileri · Yönetim', robots: { index: false } };

export default function AdminFeedPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
      <Feed />
    </Suspense>
  );
}

const fmt = (v: string) =>
  new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Istanbul' }).format(new Date(v));
const BTN = 'rounded-lg border border-line px-3 py-1.5 text-xs font-semibold hover:bg-canvas';

async function Feed() {
  const { supabase } = await requireAdmin('/yonetim/akis');
  const { data, error } = await supabase.from('platform_posts').select('*').order('pinned', { ascending: false }).order('created_at', { ascending: false }).limit(200);
  if (error) console.error('[AdminFeed]', error.code, error.message);
  const rows = (data ?? []) as PlatformPostRow[];

  return (
    <>
      <PageHeader title="Akış gönderileri" subtitle="Topluluk Kur adına ana sayfada “Topluluk Kur’dan” şeridinde görünen duyuru ve içerikler." />

      <section className="mb-6 rounded-2xl border border-line bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold">Yeni gönderi</h2>
        <PostForm />
      </section>

      <ul className="space-y-3">
        {rows.map((p) => (
          <li key={p.id} className="rounded-2xl border border-line bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">
                  {p.title}{' '}
                  {p.pinned ? <span className="ml-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs text-brand-700">Sabit</span> : null}
                  {p.status === 'hidden' ? <span className="ml-1 rounded-full bg-canvas px-2 py-0.5 text-xs text-muted">Gizli</span> : null}
                </p>
                {p.body ? <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-muted">{p.body}</p> : null}
                <p className="mt-2 text-xs text-muted">
                  {fmt(p.created_at)}
                  {p.link_url ? ` · ${p.link_url}` : ''}
                </p>
              </div>
              <div className="flex gap-2">
                <form action={updatePlatformPost}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="pinned" value={p.pinned ? 'false' : 'true'} />
                  <button type="submit" className={BTN}>{p.pinned ? 'Sabiti kaldır' : 'Sabitle'}</button>
                </form>
                <form action={updatePlatformPost}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="status" value={p.status === 'published' ? 'hidden' : 'published'} />
                  <button type="submit" className={BTN}>{p.status === 'published' ? 'Gizle' : 'Yayınla'}</button>
                </form>
                <form action={deletePlatformPost}>
                  <input type="hidden" name="id" value={p.id} />
                  <button type="submit" className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50">
                    Sil
                  </button>
                </form>
              </div>
            </div>
          </li>
        ))}
        {rows.length === 0 ? (
          <li className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-muted">Henüz gönderi yok.</li>
        ) : null}
      </ul>
    </>
  );
}
