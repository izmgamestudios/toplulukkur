// src/app/panel/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageHeader, StatRow } from '@/components/dashboard/shell';
import { VerifiedBadge } from '@/components/verified-badge';
import { requireUser } from '@/lib/auth';
import { ROLE_LABELS, STAFF_ROLES } from '@/lib/domain';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatDateTime } from '@/lib/time';
import { CreateCommunityForm } from './create-community-form';

export const metadata: Metadata = { title: 'Panel' };

export default function PanelPage() {
  return (
    <div className="max-w-6xl">
      <Suspense fallback={<PanelSkeleton />}>
        <PanelContent />
      </Suspense>
    </div>
  );
}

async function PanelContent() {
  const user = await requireUser('/panel');
  const supabase = await createSupabaseServerClient();

  const [{ data: memberships, error }, { data: isAdmin }] = await Promise.all([
    supabase
      .from('community_members')
      .select('role, joined_at, communities(id, slug, name, description, verified, approval_status)')
      .eq('user_id', user.id)
      .order('joined_at', { ascending: false }),
    supabase.rpc('is_platform_admin'),
  ]);
  if (error) console.error('[PanelContent]', error.code, error.message);

  const items = (memberships ?? []).filter((m) => m.communities !== null);
  const managed = items.filter((m) => STAFF_ROLES.includes(m.role));
  const joined = items.filter((m) => !STAFF_ROLES.includes(m.role));
  const ownsCommunity = items.some((m) => m.role === 'owner');
  const communityIds = items.map((m) => m.communities!.id);

  // Member feed: upcoming events + latest published posts across every joined community (RLS-scoped).
  const nowIso = new Date().toISOString();
  const [events, posts] = communityIds.length
    ? await Promise.all([
        supabase
          .from('events')
          .select('id, title, starts_at, mode, communities(slug, name)')
          .in('community_id', communityIds)
          .gte('starts_at', nowIso)
          .order('starts_at')
          .limit(6),
        supabase
          .from('community_posts')
          .select('id, kind, title, body, media_url, created_at, communities(slug, name)')
          .in('community_id', communityIds)
          .eq('status', 'published')
          .order('created_at', { ascending: false })
          .limit(6),
      ])
    : [{ data: [] }, { data: [] }];

  const roleLabel = isAdmin ? 'Platform admini' : ownsCommunity ? 'Topluluk kurucusu' : 'Üye';

  return (
    <>
      <PageHeader
        title={`Merhaba${user.email ? `, ${user.email.split('@')[0]}` : ''}`}
        subtitle={`Rolün: ${roleLabel}`}
        actions={
          isAdmin ? (
            <Link href="/yonetim" className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white">
              Yönetim paneli
            </Link>
          ) : null
        }
      />
      <StatRow
        stats={[
          { label: 'Yönettiğim topluluk', value: managed.length },
          { label: 'Üye olduğum', value: joined.length },
          { label: 'Yaklaşan etkinlik', value: events.data?.length ?? 0 },
          { label: 'Yeni paylaşım', value: posts.data?.length ?? 0 },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section aria-labelledby="managed">
            <h2 id="managed" className="text-lg font-semibold">
              Yönettiğin topluluklar
            </h2>
            {managed.length === 0 ? (
              <p className="mt-3 rounded-2xl border border-dashed border-line bg-white p-6 text-sm text-muted">
                Henüz yönettiğin bir topluluk yok. Sağdaki formla ilk topluluğunu aç.
              </p>
            ) : (
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {managed.map((m) => (
                  <li key={m.communities!.id}>
                    <Link href={`/panel/${m.communities!.slug}`} className="block h-full rounded-2xl border border-line bg-white p-5 hover:border-brand-500">
                      <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-brand-700">
                        {ROLE_LABELS[m.role]}
                        {m.communities!.approval_status === 'pending' ? (
                          <span className="rounded bg-amber-100 px-1.5 normal-case tracking-normal text-amber-800">İncelemede</span>
                        ) : null}
                      </span>
                      <span className="mt-1 flex items-center gap-1.5 text-lg font-semibold">
                        {m.communities!.name}
                        {m.communities!.verified ? <VerifiedBadge size="sm" /> : null}
                      </span>
                      {m.communities!.description ? <p className="mt-1 line-clamp-2 text-sm text-muted">{m.communities!.description}</p> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="feed">
            <h2 id="feed" className="text-lg font-semibold">
              Topluluklarından
            </h2>
            {(events.data?.length ?? 0) + (posts.data?.length ?? 0) === 0 ? (
              <p className="mt-3 rounded-2xl border border-dashed border-line bg-white p-6 text-sm text-muted">
                Üye olduğun topluluklardaki etkinlik ve paylaşımlar burada görünür.{' '}
                <Link href="/" className="font-semibold text-brand-700 underline">
                  Topluluk keşfet
                </Link>
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {(events.data ?? []).map((e) => (
                  <li key={e.id} className="rounded-2xl border border-line bg-white p-4 text-sm">
                    <span className="rounded bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">Etkinlik</span>{' '}
                    <span className="font-semibold">{e.title}</span>
                    <span className="block text-muted">
                      {formatDateTime(e.starts_at)} ·{' '}
                      <Link href={`/c/${e.communities?.slug}`} className="hover:underline">
                        {e.communities?.name}
                      </Link>
                    </span>
                  </li>
                ))}
                {(posts.data ?? []).map((p) => (
                  <li key={p.id} className="rounded-2xl border border-line bg-white p-4 text-sm">
                    <span className="rounded bg-canvas px-2 py-0.5 text-xs font-semibold">
                      {p.kind === 'image' ? 'Görsel' : p.kind === 'video' ? 'Video' : 'Yazı'}
                    </span>{' '}
                    <span className="font-semibold">{p.title ?? p.body?.slice(0, 80)}</span>
                    <span className="block text-muted">
                      <Link href={`/c/${p.communities?.slug}`} className="hover:underline">
                        {p.communities?.name}
                      </Link>{' '}
                      · {formatDateTime(p.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {joined.length > 0 ? (
            <section aria-labelledby="joined">
              <h2 id="joined" className="text-lg font-semibold">
                Üye olduğun topluluklar
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {joined.map((m) => (
                  <li key={m.communities!.id}>
                    <Link href={`/c/${m.communities!.slug}`} className="flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-sm hover:border-brand-500">
                      {m.communities!.name}
                      {m.communities!.verified ? <VerifiedBadge size="sm" /> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside id="topluluk-kur" className="h-fit scroll-mt-20 rounded-2xl border border-line bg-white p-6">
          {ownsCommunity ? (
            <>
              <h2 className="text-lg font-semibold">Ücretsiz plan</h2>
              <p className="mt-2 text-sm text-muted">Ücretsiz planda 1 topluluk açabilirsin. Birden fazla topluluk Pro planla gelecek.</p>
            </>
          ) : (
            <>
              <h2 className="text-lg font-semibold">Kendi topluluğunu kur</h2>
              <p className="mb-4 mt-1 text-sm text-muted">Topluluğunu aç, adresini al; kurucu paneli açılır.</p>
              <CreateCommunityForm />
            </>
          )}
        </aside>
      </div>
    </>
  );
}

function PanelSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Panel yükleniyor">
      <div className="h-9 w-64 animate-pulse rounded-lg bg-line" />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="h-48 animate-pulse rounded-2xl bg-white" />
        <div className="h-72 animate-pulse rounded-2xl bg-white" />
      </div>
    </div>
  );
}
