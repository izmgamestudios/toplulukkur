// src/app/panel/[slug]/icerik/page.tsx
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { formatDateTime } from '@/lib/time';
import { getCommunityContext } from '../community-context';
import { CommunityHeader } from '../community-header';
import { moderateOwnPost } from './actions';
import { PostForm } from './post-form';

export const metadata: Metadata = { title: 'İçerik & galeri' };

const KIND_LABEL = { text: 'Yazı', image: 'Görsel', video: 'Video' } as const;

export default function CommunityContentPage({ params }: PageProps<'/panel/[slug]/icerik'>) {
  return (
    <div className="max-w-[1400px]">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
        <ContentTab params={params} />
      </Suspense>
    </div>
  );
}

async function ContentTab({ params }: { params: PageProps<'/panel/[slug]/icerik'>['params'] }) {
  const { slug } = await params;
  const ctx = await getCommunityContext(slug, '/icerik');
  const { supabase, community, isStaff } = ctx;

  const { data: posts, error } = await supabase
    .from('community_posts')
    .select('id, kind, title, body, media_url, status, created_at')
    .eq('community_id', community.id)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) console.error('[ContentTab]', error.code, error.message);

  return (
    <>
      <CommunityHeader ctx={ctx} active="icerik" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
        <section aria-labelledby="new-post" className="h-fit rounded-2xl border border-line bg-white p-5">
          <h2 id="new-post" className="mb-3 font-semibold">
            Yeni paylaşım
          </h2>
          {isStaff ? (
            <>
              <PostForm slug={community.slug} />
              <p className="mt-3 text-xs text-muted">
                Görseller bağlantı olarak eklenir; telif hakkı sende olan ya da izinli görselleri kullan. Kurallara aykırı içerik
                platform yönetimi tarafından gizlenebilir.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted">İçerik eklemek için ekip yetkisi gerekiyor.</p>
          )}
        </section>

        <section aria-labelledby="posts">
          <h2 id="posts" className="mb-3 font-semibold">
            Paylaşımlar ({posts?.length ?? 0})
          </h2>
          {!posts?.length ? (
            <p className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-muted">
              İlk görselini ya da duyurunu ekle; topluluk sayfanda galeri olarak görünür.
            </p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {posts.map((p) => (
                <li key={p.id} className={`overflow-hidden rounded-2xl border bg-white ${p.status === 'hidden' ? 'border-amber-300 opacity-70' : 'border-line'}`}>
                  {p.kind === 'image' && p.media_url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- founder-provided https URL
                    <img src={p.media_url} alt={p.title ?? ''} referrerPolicy="no-referrer" loading="lazy" className="aspect-video w-full object-cover" />
                  ) : null}
                  <div className="p-4">
                    <p className="text-xs text-muted">
                      {KIND_LABEL[p.kind]} · {formatDateTime(p.created_at)}
                      {p.status === 'hidden' ? ' · Gizli' : ''}
                    </p>
                    {p.title ? <p className="mt-1 font-semibold">{p.title}</p> : null}
                    {p.body ? <p className="mt-1 line-clamp-3 text-sm text-muted">{p.body}</p> : null}
                    {p.kind === 'video' && p.media_url ? <p className="mt-1 truncate text-xs text-brand-700">{p.media_url}</p> : null}
                    {isStaff ? (
                      <div className="mt-3 flex gap-2">
                        <form action={moderateOwnPost}>
                          <input type="hidden" name="postId" value={p.id} />
                          <input type="hidden" name="action" value={p.status === 'hidden' ? 'publish' : 'hide'} />
                          <button type="submit" className="rounded-lg border border-line px-3 py-1 text-xs font-semibold">
                            {p.status === 'hidden' ? 'Yayına al' : 'Gizle'}
                          </button>
                        </form>
                        <form action={moderateOwnPost}>
                          <input type="hidden" name="postId" value={p.id} />
                          <input type="hidden" name="action" value="delete" />
                          <button type="submit" className="rounded-lg border border-red-200 px-3 py-1 text-xs font-semibold text-red-700">
                            Sil
                          </button>
                        </form>
                      </div>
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
