// src/app/panel/[slug]/community-header.tsx
import Link from 'next/link';
import { levelFor, ROLE_LABELS } from '@/lib/domain';
import type { CommunityContext } from './community-context';

export type PanelTab = 'kisiler' | 'etkinlikler' | 'icerik' | 'linkler' | 'profil' | 'paylas';

const TABS: { key: PanelTab; label: string; href: (slug: string) => string }[] = [
  { key: 'kisiler', label: 'Kişiler', href: (slug) => `/panel/${slug}` },
  { key: 'etkinlikler', label: 'Etkinlikler', href: (slug) => `/panel/${slug}/etkinlikler` },
  { key: 'icerik', label: 'İçerik & galeri', href: (slug) => `/panel/${slug}/icerik` },
  { key: 'linkler', label: 'İletişim & linkler', href: (slug) => `/panel/${slug}/linkler` },
  { key: 'profil', label: 'Profil & kurallar', href: (slug) => `/panel/${slug}/profil` },
  { key: 'paylas', label: 'Paylaş & QR', href: (slug) => `/panel/${slug}/paylas` },
];

export async function CommunityHeader({ ctx, active }: { ctx: CommunityContext; active: PanelTab }) {
  const { supabase, community, role, isPlatformAdmin, isMember } = ctx;

  const [xpResult, streakResult, membersResult] = await Promise.all([
    supabase.rpc('community_xp', { p_community: community.id }),
    supabase.rpc('community_streak', { p_community: community.id }),
    supabase
      .from('community_members')
      .select('user_id', { count: 'exact', head: true })
      .eq('community_id', community.id),
  ]);

  const level = levelFor(xpResult.data ?? 0);
  const streak = streakResult.data ?? 0;
  const memberCount = membersResult.count ?? 0;

  return (
    <header>
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">{community.name}</h1>
          <p className="mt-1 text-sm text-muted">
            Rolün: {isPlatformAdmin && !isMember ? 'Platform admini' : ROLE_LABELS[role]} · {memberCount} ekip/üye hesabı ·{' '}
            {community.is_public ? (
              <Link href={`/c/${community.slug}`} className="text-brand-700 underline">
                /c/{community.slug}
              </Link>
            ) : (
              'Gizli topluluk'
            )}
          </p>
        </div>

        <div className="flex w-full max-w-md gap-3">
          <section aria-label="Haftalık seri" className="w-32 shrink-0 rounded-2xl border border-line bg-white p-4 text-center">
            <span className="block text-2xl font-bold">{streak}</span>
            <span className="text-xs text-muted">haftalık seri</span>
          </section>
          <section aria-label="Seviye" className="flex-1 rounded-2xl border border-line bg-white p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-lg font-bold">{level.name}</span>
              <span className="text-sm text-muted">{level.xp} XP</span>
            </div>
            <div
              className="mt-3 h-2 overflow-hidden rounded-full bg-canvas"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={level.progress}
              aria-label="Sonraki seviyeye ilerleme"
            >
              <div className="h-full rounded-full bg-brand-500" style={{ width: `${level.progress}%` }} />
            </div>
            <p className="mt-2 text-xs text-muted">
              {level.nextName ? `${level.nextName} seviyesine ${level.remaining} XP kaldı.` : 'En üst seviyedesin.'}
            </p>
          </section>
        </div>
      </div>

      {community.approval_status === 'pending' ? (
        <p role="status" className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>İncelemede.</strong> Topluluğun Topluluk Kur ekibinin onayını bekliyor. Bu sürede profilini, kurallarını ve
          linklerini hazırlayabilirsin; onaylanınca herkese açık olur. Ziyaretçiler şimdilik &quot;Pek yakında&quot; önizlemesini görür.
        </p>
      ) : community.approval_status === 'rejected' ? (
        <p role="alert" className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <strong>Onaylanmadı.</strong> {community.rejection_reason ?? 'Ayrıntı için bizimle iletişime geç.'}
        </p>
      ) : null}

      <nav aria-label="Topluluk paneli" className="mt-6 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((tab) => {
          const isActive = tab.key === active;
          return (
            <Link
              key={tab.key}
              href={tab.href(community.slug)}
              aria-current={isActive ? 'page' : undefined}
              className={`-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm font-medium ${
                isActive ? 'border-brand-600 text-ink' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
