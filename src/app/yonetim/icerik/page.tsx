// src/app/yonetim/icerik/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageHeader, StatRow } from '@/components/dashboard/shell';
import { formatDateTime } from '@/lib/time';
import { requireAdmin } from '../admin-context';
import { moderatePost } from './actions';

export const metadata: Metadata = { title: 'İçerik · Yönetim', robots: { index: false } };

const KIND_LABEL = { text: 'Yazı', image: 'Görsel', video: 'Video' } as const;
const FILTERS = [
  { key: 'all', label: 'Tümü' },
  { key: 'published', label: 'Yayında' },
  { key: 'hidden', label: 'Gizlenmiş' },
] as const;

export default function AdminContentPage({ searchParams }: PageProps<'/yonetim/icerik'>) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<'/yonetim/icerik'>['searchParams'] }) {
  const { supabase } = await requireAdmin('/yonetim/icerik');
  const sp = await searchParams;
  const raw = typeof sp.durum === 'string' ? sp.durum : 'all';
  const status = FILTERS.some((f) => f.key === raw) ? raw : 'all';

  const { data, error } = await supabase.rpc('admin_posts', { p_status: status === 'all' ? null : status, p_limit: 200 });
  if (error) console.error('[AdminContent]', error.code, error.message);
  const posts = data ?? [];

  return (
    <>
      <PageHeader title="İçerik ve galeri" subtitle="Toplulukların yazı, görsel ve video paylaşımları. Kurallara aykırı olanı gizle ya da sil." />
      <StatRow
        stats={[
          { label: 'Listelenen', value: posts.length },
          { label: 'Görsel', value: posts.filter((p) => p.kind === 'image').length },
          { label: 'Video', value: posts.filter((p) => p.kind === 'video').length },
          { label: 'Gizlenmiş', value: posts.filter((p) => p.status === 'hidden').length, tone: 'warn' },
        ]}
      />
      <nav aria-label="Durum filtresi" className="mb-4 flex gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={f.key === 'all' ? '/yonetim/icerik' : `/yonetim/icerik?durum=${f.key}`}
            aria-current={status === f.key ? 'page' : undefined}
            className={`rounded-full px-3 py-1.5 text-sm ${status === f.key ? 'bg-ink text-white' : 'border border-line bg-white'}`}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      {posts.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-muted">Henüz içerik yok.</p>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {posts.map((p) => (
            <li key={p.id} className={`flex gap-4 rounded-2xl border bg-white p-4 ${p.status === 'hidden' ? 'border-amber-300' : 'border-line'}`}>
              {p.kind === 'image' && p.media_url ? (
                // eslint-disable-next-line @next/next/no-img-element -- admin-moderated external URLs, no optimizer domain list
                <img src={p.media_url} alt="" referrerPolicy="no-referrer" loading="lazy" className="size-24 shrink-0 rounded-xl object-cover" />
              ) : (
                <span className="grid size-24 shrink-0 place-items-center rounded-xl bg-canvas text-xs font-semibold text-muted">{KIND_LABEL[p.kind]}</span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted">
                  <Link href={`/c/${p.community_slug}`} className="font-semibold text-ink hover:underline">
                    {p.community_name}
                  </Link>{' '}
                  · {KIND_LABEL[p.kind]} · {formatDateTime(p.created_at)}
                </p>
                {p.title ? <p className="mt-1 font-semibold">{p.title}</p> : null}
                {p.body ? <p className="mt-1 line-clamp-3 text-sm text-muted">{p.body}</p> : null}
                {p.media_url && p.kind === 'video' ? (
                  <a href={p.media_url} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 block truncate text-xs text-brand-700 underline">
                    {p.media_url}
                  </a>
                ) : null}
                <p className="mt-1 text-xs text-muted">{p.author_email ?? '—'}</p>
                <div className="mt-2 flex gap-2">
                  <form action={moderatePost}>
                    <input type="hidden" name="postId" value={p.id} />
                    <input type="hidden" name="action" value={p.status === 'hidden' ? 'publish' : 'hide'} />
                    <button type="submit" className="rounded-lg border border-line px-3 py-1 text-xs font-semibold hover:bg-canvas">
                      {p.status === 'hidden' ? 'Yayına al' : 'Gizle'}
                    </button>
                  </form>
                  <form action={moderatePost}>
                    <input type="hidden" name="postId" value={p.id} />
                    <input type="hidden" name="action" value="delete" />
                    <button type="submit" className="rounded-lg border border-red-200 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50">
                      Sil
                    </button>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
