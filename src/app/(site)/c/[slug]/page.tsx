// src/app/(site)/c/[slug]/page.tsx
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { LinkTypeBadge, LocationLabel } from '@/components/link-badge';
import { AdSlot } from '@/components/ads/ad-slot';
import { EditDock } from '@/components/edit-dock';
import { VerifiedBadge } from '@/components/verified-badge';
import { getCurrentUser } from '@/lib/auth';
import type { LinkScope, LinkType } from '@/lib/database.types';
import { SLUG_PATTERN, ROLE_LABELS } from '@/lib/domain';
import { hasSupabaseEnv } from '@/lib/env';
import { LINK_TYPES } from '@/lib/links';
import { toEmbedUrl } from '@/lib/media';
import { JOIN_SOURCES, joinUrl, qrSvg, type JoinSource } from '@/lib/qr';
import { PLATFORM_DISCLAIMER } from '@/lib/safety';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatDateTime } from '@/lib/time';
import { leaveAsMember } from './actions';
import { JoinForm, MemberJoin } from './join-form';

/** Contact-type links first (how to reach), then community channels. */
const TYPE_ORDER: LinkType[] = ['website', 'email', 'phone', 'form', 'whatsapp', 'telegram', 'discord', 'slack', 'skool', 'instagram', 'x', 'linkedin', 'facebook', 'youtube', 'tiktok'];

export default function PublicCommunityPage({ params, searchParams }: PageProps<'/c/[slug]'>) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 md:py-12">
      <AdSlot slot="content_top" className="mb-6" />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
        <PublicCommunity params={params} searchParams={searchParams} />
      </Suspense>
      <AdSlot slot="content_bottom" className="mt-8" />
      <AdSlot slot="sidebar" className="mt-6 max-w-sm" />
    </main>
  );
}

async function PublicCommunity({
  params,
  searchParams,
}: {
  params: PageProps<'/c/[slug]'>['params'];
  searchParams: PageProps<'/c/[slug]'>['searchParams'];
}) {
  const { slug } = await params;
  const query = await searchParams;
  const rawSource = Array.isArray(query.kaynak) ? query.kaynak[0] : query.kaynak;
  const source = JOIN_SOURCES.includes(rawSource as JoinSource) ? (rawSource as JoinSource) : undefined;
  if (!SLUG_PATTERN.test(slug) || !hasSupabaseEnv()) notFound();

  const supabase = await createSupabaseServerClient();
  const { data: community } = await supabase
    .from('communities')
    .select('id, name, slug, description, about, cover_url, verified, is_official, size_tier, waiver_text, consent_text, created_at')
    .eq('slug', slug)
    .eq('is_public', true)
    .maybeSingle();
  if (!community) {
    const { data: teaser } = await supabase.rpc('community_teaser', { p_slug: slug });
    if (teaser?.[0]) return <ComingSoon name={teaser[0].name} description={teaser[0].description} coverUrl={teaser[0].cover_url} />;
    notFound();
  }

  const user = await getCurrentUser();
  const nowIso = new Date().toISOString();
  const [linksResult, eventsResult, postsResult, membersResult, membershipResult, adminResult] = await Promise.all([
    supabase
      .from('community_links')
      .select('id, type, title, scope, country_code, city')
      .eq('community_id', community.id)
      .eq('status', 'approved'),
    supabase
      .from('events')
      .select('id, title, starts_at, mode, location')
      .eq('community_id', community.id)
      .gte('starts_at', nowIso)
      .order('starts_at')
      .limit(5),
    supabase
      .from('community_posts')
      .select('id, kind, title, body, media_url, created_at')
      .eq('community_id', community.id)
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(48),
    supabase.from('community_members').select('user_id', { count: 'exact', head: true }).eq('community_id', community.id),
    user
      ? supabase.from('community_members').select('role').eq('community_id', community.id).eq('user_id', user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    user ? supabase.rpc('is_platform_admin') : Promise.resolve({ data: false }),
  ]);

  const links = (linksResult.data ?? []).sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type));
  const events = eventsResult.data ?? [];
  const posts = postsResult.data ?? [];
  const images = posts.filter((p) => p.kind === 'image' && p.media_url);
  const videos = posts.filter((p) => p.kind === 'video' && p.media_url);
  const texts = posts.filter((p) => p.kind === 'text');
  const role = membershipResult.data?.role ?? null;
  const isPlatformAdmin = adminResult.data === true;
  const canEdit = isPlatformAdmin || role === 'owner' || role === 'admin' || role === 'moderator';
  const svg = await qrSvg(joinUrl(community.slug, 'qr'));
  const leave = leaveAsMember.bind(null, community.slug);

  return (
    <article>
      {canEdit ? <EditDock slug={community.slug} roleLabel={role ? ROLE_LABELS[role] : 'Platform admini'} /> : null}
      <header className="overflow-hidden rounded-3xl border border-line bg-white">
        {community.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- founder-provided https cover; no optimizer allowlist
          <img src={community.cover_url} alt="" referrerPolicy="no-referrer" className="aspect-[3/1] w-full object-cover" />
        ) : (
          <div className="aspect-[5/1] w-full bg-gradient-to-br from-brand-500 to-brand-700" aria-hidden="true" />
        )}
        <div className="p-6">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {community.is_official ? <span className="rounded-full bg-ink px-2 py-0.5 font-semibold text-white">Resmi kurum</span> : null}
            {community.size_tier ? (
              <span className="rounded-full bg-canvas px-2 py-0.5 font-semibold">{community.size_tier} kişilik topluluk</span>
            ) : null}
            <span className="text-muted">{membersResult.count ?? 0} üye hesabı</span>
          </div>
          <h1 className="mt-2 flex flex-wrap items-center gap-2 text-3xl font-bold tracking-tight md:text-4xl">
            {community.name}
            {community.verified ? <VerifiedBadge withLabel /> : null}
          </h1>
          {community.description ? <p className="mt-2 text-lg text-muted">{community.description}</p> : null}
        </div>
      </header>

      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-10">
          {links.length > 0 ? (
            <section aria-labelledby="contact-title">
              <h2 id="contact-title" className="mb-3 text-lg font-semibold">
                İletişim ve kanallar
              </h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {links.map((link) => (
                  <li key={link.id}>
                    <a
                      href={`/go/${link.id}`}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 hover:border-brand-500"
                    >
                      <LinkTypeBadge type={link.type} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{link.title}</span>
                        <span className="block text-xs text-muted">{LINK_TYPES[link.type].label}</span>
                        <LocationLabel scope={link.scope as LinkScope} countryCode={link.country_code} city={link.city} />
                      </span>
                      <span aria-hidden="true" className="text-muted">↗</span>
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted">Bağlantılar Topluluk Kur ekibi tarafından kontrol edilip onaylanır.</p>
            </section>
          ) : null}

          {community.about ? (
            <section aria-labelledby="about-title">
              <h2 id="about-title" className="mb-3 text-lg font-semibold">
                Hakkımızda
              </h2>
              <p className="whitespace-pre-line leading-relaxed">{community.about}</p>
            </section>
          ) : null}

          {images.length > 0 ? (
            <section aria-labelledby="gallery-title">
              <h2 id="gallery-title" className="mb-3 text-lg font-semibold">
                Galeri
              </h2>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {images.map((img) => (
                  <li key={img.id}>
                    <a href={img.media_url!} target="_blank" rel="noopener noreferrer nofollow" className="group block overflow-hidden rounded-xl border border-line bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element -- founder-provided https image */}
                      <img src={img.media_url!} alt={img.title ?? ''} referrerPolicy="no-referrer" loading="lazy" className="aspect-square w-full object-cover transition group-hover:scale-105" />
                    </a>
                    {img.title ? <p className="mt-1 truncate text-xs text-muted">{img.title}</p> : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {videos.length > 0 ? (
            <section aria-labelledby="video-title">
              <h2 id="video-title" className="mb-3 text-lg font-semibold">
                Videolar
              </h2>
              <ul className="grid gap-4 sm:grid-cols-2">
                {videos.map((v) => {
                  const embed = toEmbedUrl(v.media_url!);
                  return embed ? (
                    <li key={v.id}>
                      <iframe
                        src={embed}
                        title={v.title ?? 'Topluluk videosu'}
                        loading="lazy"
                        sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
                        allow="encrypted-media; picture-in-picture; fullscreen"
                        referrerPolicy="strict-origin-when-cross-origin"
                        className="aspect-video w-full rounded-xl border border-line"
                      />
                      {v.title ? <p className="mt-1 text-sm font-medium">{v.title}</p> : null}
                    </li>
                  ) : null;
                })}
              </ul>
            </section>
          ) : null}

          {texts.length > 0 ? (
            <section aria-labelledby="posts-title">
              <h2 id="posts-title" className="mb-3 text-lg font-semibold">
                Duyurular
              </h2>
              <ul className="space-y-3">
                {texts.map((p) => (
                  <li key={p.id} className="rounded-2xl border border-line bg-white p-4">
                    <p className="text-xs text-muted">{formatDateTime(p.created_at)}</p>
                    {p.title ? <p className="mt-1 font-semibold">{p.title}</p> : null}
                    <p className="mt-1 whitespace-pre-line text-sm">{p.body}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {events.length > 0 ? (
            <section aria-labelledby="events-title">
              <h2 id="events-title" className="mb-3 text-lg font-semibold">
                Yaklaşan etkinlikler
              </h2>
              <ul className="space-y-3">
                {events.map((event) => (
                  <li key={event.id} className="rounded-2xl border border-line bg-white p-4">
                    <p className="text-sm font-medium text-brand-700">{formatDateTime(event.starts_at)}</p>
                    <p className="font-semibold">{event.title}</p>
                    {event.location ? <p className="text-sm text-muted">{event.location}</p> : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <aside className="rounded-2xl border border-line bg-canvas p-4 text-xs text-muted">
            <p>{PLATFORM_DISCLAIMER}</p>
            <p className="mt-2">
              Para/bağış isteme, taciz, ırkçılık veya zorbalık görürsen{' '}
              <Link href={`/sikayet?topluluk=${community.slug}`} className="font-semibold text-brand-700 underline">
                şikayet et
              </Link>
              . Destek kanalları için{' '}
              <Link href="/kurallar" className="underline">
                kurallar ve destek
              </Link>
              .
            </p>
          </aside>
        </div>

        <aside className="h-fit space-y-4 md:sticky md:top-24">
          <div className="rounded-2xl border border-line bg-white p-6">
            <h2 className="mb-4 text-lg font-semibold">Topluluğa katıl</h2>
            {role ? (
              <div className="space-y-3 text-sm">
                <p className="rounded-xl bg-emerald-50 p-3 text-emerald-800">
                  Bu topluluktasın · <strong>{ROLE_LABELS[role]}</strong>
                </p>
                {role === 'owner' || role === 'admin' || role === 'moderator' ? (
                  <Link href={`/panel/${community.slug}`} className="block rounded-xl bg-ink px-4 py-2 text-center font-semibold text-white">
                    Topluluk panelini aç
                  </Link>
                ) : (
                  <form action={leave}>
                    <button type="submit" className="text-xs text-muted underline">
                      Topluluktan ayrıl
                    </button>
                  </form>
                )}
              </div>
            ) : user ? (
              <MemberJoin slug={community.slug} waiverText={community.waiver_text} />
            ) : (
              <>
                <JoinForm
                  slug={community.slug}
                  communityName={community.name}
                  source={source}
                  waiverText={community.waiver_text}
                  consentText={community.consent_text}
                />
                <p className="mt-3 text-center text-xs text-muted">
                  Hesabın var mı?{' '}
                  <Link href={`/giris?next=/c/${community.slug}`} className="font-semibold text-brand-700 underline">
                    Giriş yapıp üye ol
                  </Link>
                </p>
              </>
            )}
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4">
            <div className="w-24 shrink-0 [&_svg]:h-auto [&_svg]:w-full" role="img" aria-label="Bu katılım sayfasının QR kodu" dangerouslySetInnerHTML={{ __html: svg }} />
            <div className="text-sm">
              <p className="font-semibold">Telefonla aç ya da paylaş</p>
              <a href={`/c/${community.slug}/qr?format=png&indir=1`} className="text-brand-700 underline">
                QR kodunu indir
              </a>
            </div>
          </div>
          <Link href={`/sikayet?topluluk=${community.slug}`} className="block text-center text-xs text-muted underline">
            Bu topluluğu bildir
          </Link>
        </aside>
      </div>
    </article>
  );
}

/** Shown while a member-created community waits for admin approval. */
function ComingSoon({ name, description, coverUrl }: { name: string; description: string | null; coverUrl: string | null }) {
  return (
    <article className="relative overflow-hidden rounded-3xl border border-line bg-white">
      <div aria-hidden="true" className="pointer-events-none select-none blur-md">
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- founder-provided https cover, shown blurred
          <img src={coverUrl} alt="" referrerPolicy="no-referrer" className="aspect-[3/1] w-full object-cover" />
        ) : (
          <div className="aspect-[3/1] w-full bg-gradient-to-br from-brand-500 to-brand-700" />
        )}
        <div className="space-y-3 p-6">
          <div className="h-8 w-2/3 rounded-lg bg-line" />
          <div className="h-4 w-full rounded bg-canvas" />
          <div className="h-4 w-5/6 rounded bg-canvas" />
          <div className="grid grid-cols-3 gap-2 pt-2">
            <div className="aspect-square rounded-xl bg-canvas" />
            <div className="aspect-square rounded-xl bg-canvas" />
            <div className="aspect-square rounded-xl bg-canvas" />
          </div>
        </div>
      </div>
      <div className="absolute inset-0 grid place-items-center bg-white/40 p-6 text-center">
        <div className="max-w-md rounded-2xl border border-line bg-white/95 p-6 shadow-lg">
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Pek yakında</span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight">{name}</h1>
          {description ? <p className="mt-2 text-sm text-muted">{description}</p> : null}
          <p className="mt-3 text-sm text-muted">
            Bu topluluk Topluluk Kur ekibinin onayını bekliyor. Onaylandığında sayfası ve katılım formu burada açılacak.
          </p>
          <Link href="/" className="mt-4 inline-block rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white">
            Diğer toplulukları keşfet
          </Link>
        </div>
      </div>
    </article>
  );
}
