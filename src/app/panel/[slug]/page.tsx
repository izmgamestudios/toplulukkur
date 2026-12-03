// src/app/panel/[slug]/page.tsx
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { requireUser } from '@/lib/auth';
import type { LifecycleStage } from '@/lib/database.types';
import { levelFor, ROLE_LABELS, STAFF_ROLES, STAGE_LABELS, STAGES } from '@/lib/domain';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AddContactForm } from './add-contact-form';
import { StageSelect } from './stage-select';

export default function CommunityPanelPage({ params }: PageProps<'/panel/[slug]'>) {
  return (
    <main className="mx-auto max-w-[1400px] px-4 py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
        <CommunityPanel params={params} />
      </Suspense>
    </main>
  );
}

async function CommunityPanel({ params }: { params: PageProps<'/panel/[slug]'>['params'] }) {
  const { slug } = await params;
  const user = await requireUser(`/panel/${slug}`);
  const supabase = await createSupabaseServerClient();

  const { data: community } = await supabase
    .from('communities')
    .select('id, slug, name, description, is_public')
    .eq('slug', slug)
    .maybeSingle();

  if (!community) notFound();

  const { data: membership } = await supabase
    .from('community_members')
    .select('role')
    .eq('community_id', community.id)
    .eq('user_id', user.id)
    .maybeSingle();

  // Public communities are readable by anyone; the panel is only for members.
  if (!membership) notFound();

  const isStaff = STAFF_ROLES.includes(membership.role);

  const [contactsResult, xpResult, membersResult] = await Promise.all([
    isStaff
      ? supabase
          .from('contacts')
          .select('id, full_name, email, phone, stage, source, consent_at, created_at')
          .eq('community_id', community.id)
          .order('created_at', { ascending: false })
          .limit(500)
      : Promise.resolve({ data: [], error: null }),
    supabase.rpc('community_xp', { p_community: community.id }),
    supabase
      .from('community_members')
      .select('user_id', { count: 'exact', head: true })
      .eq('community_id', community.id),
  ]);

  const contacts = contactsResult.data ?? [];
  const level = levelFor(xpResult.data ?? 0);
  const memberCount = membersResult.count ?? 0;

  const byStage = new Map<LifecycleStage, typeof contacts>(STAGES.map((stage) => [stage, []]));
  for (const contact of contacts) {
    byStage.get(contact.stage)?.push(contact);
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <Link href="/panel" className="text-sm text-muted hover:text-ink">
            ← Panel
          </Link>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">{community.name}</h1>
          <p className="mt-1 text-sm text-muted">
            Rolün: {ROLE_LABELS[membership.role]} · {memberCount} ekip/üye hesabı ·{' '}
            {community.is_public ? (
              <Link href={`/c/${community.slug}`} className="text-brand-700 underline">
                Katılım sayfası: /c/{community.slug}
              </Link>
            ) : (
              'Gizli topluluk'
            )}
          </p>
        </div>

        <section aria-label="Seviye" className="w-full max-w-sm rounded-2xl border border-line bg-white p-5">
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

      {isStaff ? (
        <div className="mt-8 grid gap-6 xl:grid-cols-[300px_1fr]">
          <aside className="h-fit rounded-2xl border border-line bg-white p-5">
            <h2 className="mb-3 font-semibold">Kişi ekle</h2>
            <AddContactForm slug={community.slug} />
          </aside>

          <section aria-label="Yaşam döngüsü panosu" className="overflow-x-auto pb-2">
            <div className="grid min-w-[1100px] grid-cols-7 gap-3">
              {STAGES.map((stage) => {
                const items = byStage.get(stage) ?? [];
                return (
                  <div key={stage} className="rounded-2xl border border-line bg-white p-3">
                    <h3 className="flex items-center justify-between text-sm font-semibold">
                      {STAGE_LABELS[stage]}
                      <span className="rounded-full bg-canvas px-2 py-0.5 text-xs text-muted">{items.length}</span>
                    </h3>
                    <ul className="mt-3 space-y-2">
                      {items.map((contact) => (
                        <li key={contact.id} className="rounded-xl border border-line p-3">
                          <p className="truncate text-sm font-medium" title={contact.full_name}>
                            {contact.full_name}
                          </p>
                          {contact.email ? (
                            <p className="truncate text-xs text-muted" title={contact.email}>
                              {contact.email}
                            </p>
                          ) : null}
                          <div className="mt-1 flex flex-wrap gap-1 text-[11px]">
                            {contact.source === 'join_form' ? (
                              <span className="rounded bg-brand-50 px-1.5 py-0.5 text-brand-700">Form</span>
                            ) : null}
                            {contact.consent_at ? (
                              <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">Onaylı</span>
                            ) : (
                              <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-700">Onay yok</span>
                            )}
                          </div>
                          <StageSelect contactId={contact.id} stage={contact.stage} />
                        </li>
                      ))}
                      {items.length === 0 ? <li className="py-4 text-center text-xs text-muted">Boş</li> : null}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        <p className="mt-8 rounded-2xl border border-line bg-white p-6 text-muted">
          Bu topluluğun üyesisin. Kişi yönetimi kurucu, yönetici ve moderatörlere açıktır.
        </p>
      )}
    </>
  );
}
