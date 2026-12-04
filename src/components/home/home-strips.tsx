// src/components/home/home-strips.tsx
import Link from 'next/link';
import { AdSlot } from '@/components/ads/ad-slot';
import { VerifiedBadge } from '@/components/verified-badge';
import type { PlatformPostRow } from '@/lib/database.types';
import { hasSupabaseEnv } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const FIELDS = 'id, slug, name, description, cover_url, verified, city';
type StripCommunity = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  cover_url: string | null;
  verified: boolean;
  city: string | null;
};

const STRIPS = [
  { id: 'gonullu', title: 'Gönüllü girişimler', hint: 'Üyelerin kendi emeğiyle kurduğu topluluklar' },
  { id: 'yerel', title: 'Yerel kuruluşlar', hint: 'Şehrinde ve ilçende çalışan resmî kuruluşlar' },
  { id: 'ulusal', title: 'Ulusal kuruluşlar', hint: 'Türkiye genelinde çalışan dernek ve vakıflar' },
  { id: 'uluslararasi', title: 'Uluslararası kuruluşlar', hint: 'Sınır ötesi çalışan ağlar ve kuruluşlar' },
] as const;

function Strip({ id, title, hint, items }: { id: string; title: string; hint: string; items: StripCommunity[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={`serit-${id}`} className="mt-8">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id={`serit-${id}`} className="text-lg font-bold tracking-tight">
            {title}
          </h2>
          <p className="text-sm text-muted">{hint}</p>
        </div>
        <span className="hidden text-xs text-muted sm:block">Kaydır →</span>
      </div>
      <ul
        tabIndex={0}
        aria-label={`${title} listesi, yatay kaydırılır`}
        className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3 [scrollbar-width:thin]"
      >
        {items.map((c) => (
          <li key={c.id} className="w-64 shrink-0 snap-start">
            <Link
              href={`/c/${c.slug}`}
              className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition hover:border-brand-500 hover:shadow-sm"
            >
              {c.cover_url ? (
                // eslint-disable-next-line @next/next/no-img-element -- founder-provided https cover
                <img src={c.cover_url} alt="" referrerPolicy="no-referrer" loading="lazy" className="aspect-[3/1] w-full object-cover" />
              ) : (
                <span aria-hidden="true" className="block aspect-[3/1] w-full bg-gradient-to-br from-brand-50 to-canvas" />
              )}
              <span className="flex flex-1 flex-col p-4">
                <span className="flex items-center gap-1.5 font-semibold leading-snug">
                  <span className="line-clamp-2">{c.name}</span>
                  {c.verified ? <VerifiedBadge size="sm" /> : null}
                </span>
                {c.description ? <span className="mt-1 line-clamp-2 text-sm text-muted">{c.description}</span> : null}
                <span className="mt-auto flex items-center justify-between pt-3 text-sm">
                  <span className="text-muted">{c.city ?? ''}</span>
                  <span className="font-semibold text-brand-700">İncele →</span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Announcements({ posts }: { posts: PlatformPostRow[] }) {
  if (posts.length === 0) return null;
  return (
    <section aria-labelledby="serit-duyuru" className="mt-8">
      <h2 id="serit-duyuru" className="text-lg font-bold tracking-tight">
        Topluluk Kur’dan
      </h2>
      <ul tabIndex={0} aria-label="Duyurular, yatay kaydırılır" className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3 [scrollbar-width:thin]">
        {posts.map((p) => {
          const inner = (
            <>
              {p.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element -- admin-provided https image
                <img src={p.image_url} alt="" referrerPolicy="no-referrer" loading="lazy" className="aspect-[16/9] w-full object-cover" />
              ) : null}
              <span className="flex flex-1 flex-col p-4">
                {p.pinned ? <span className="mb-1 text-[10px] font-bold uppercase tracking-wider text-brand-700">Sabit</span> : null}
                <span className="font-semibold leading-snug">{p.title}</span>
                {p.body ? <span className="mt-1 line-clamp-4 whitespace-pre-line text-sm text-muted">{p.body}</span> : null}
                {p.link_url ? <span className="mt-auto pt-3 text-sm font-semibold text-brand-700">Devamı →</span> : null}
              </span>
            </>
          );
          const cls = 'flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white';
          return (
            <li key={p.id} className="w-72 shrink-0 snap-start">
              {p.link_url?.startsWith('/') ? (
                <Link href={p.link_url} className={`${cls} transition hover:border-brand-500`}>
                  {inner}
                </Link>
              ) : p.link_url ? (
                <a href={p.link_url} target="_blank" rel="noopener noreferrer" className={`${cls} transition hover:border-brand-500`}>
                  {inner}
                </a>
              ) : (
                <div className={cls}>{inner}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Home strips: admin announcements, then one horizontally scrolling row per community group. */
export async function HomeStrips() {
  if (!hasSupabaseEnv()) return null;
  const supabase = await createSupabaseServerClient();
  const base = () => supabase.from('communities').select(FIELDS).eq('is_public', true).order('verified', { ascending: false }).order('created_at', { ascending: false }).limit(24);

  const [posts, volunteer, local, national, international] = await Promise.all([
    supabase.from('platform_posts').select('*').eq('status', 'published').order('pinned', { ascending: false }).order('created_at', { ascending: false }).limit(12),
    base().eq('is_official', false),
    base().eq('is_official', true).eq('scope', 'local'),
    base().eq('is_official', true).eq('scope', 'national'),
    base().eq('is_official', true).eq('scope', 'international'),
  ]);
  for (const r of [posts, volunteer, local, national, international]) {
    if (r.error) console.error('[HomeStrips]', r.error.code, r.error.message);
  }
  const lists = [volunteer.data ?? [], local.data ?? [], national.data ?? [], international.data ?? []] as StripCommunity[][];

  return (
    <>
      <Announcements posts={(posts.data ?? []) as PlatformPostRow[]} />
      {STRIPS.map((strip, i) => (
        <div key={strip.id}>
          <Strip id={strip.id} title={strip.title} hint={strip.hint} items={lists[i]} />
          {i === 0 ? <AdSlot slot="feed" className="mt-6 max-w-sm" /> : null}
        </div>
      ))}
    </>
  );
}
