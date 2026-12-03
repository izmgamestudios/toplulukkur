// src/app/panel/[slug]/page.tsx
import { Suspense } from 'react';
import type { LifecycleStage } from '@/lib/database.types';
import { STAGE_LABELS, STAGES } from '@/lib/domain';
import { AddContactForm } from './add-contact-form';
import { getCommunityContext } from './community-context';
import { CommunityHeader } from './community-header';
import { StageSelect } from './stage-select';

export default function CommunityPanelPage({ params }: PageProps<'/panel/[slug]'>) {
  return (
    <main className="mx-auto max-w-[1400px] px-4 py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
        <ContactsTab params={params} />
      </Suspense>
    </main>
  );
}

async function ContactsTab({ params }: { params: PageProps<'/panel/[slug]'>['params'] }) {
  const { slug } = await params;
  const ctx = await getCommunityContext(slug);
  const { supabase, community, isStaff } = ctx;

  const { data } = isStaff
    ? await supabase
        .from('contacts')
        .select('id, full_name, email, stage, source, consent_at, created_at')
        .eq('community_id', community.id)
        .order('created_at', { ascending: false })
        .limit(500)
    : { data: [] };

  const contacts = data ?? [];
  const byStage = new Map<LifecycleStage, typeof contacts>(STAGES.map((stage) => [stage, []]));
  for (const contact of contacts) {
    byStage.get(contact.stage)?.push(contact);
  }

  return (
    <>
      <CommunityHeader ctx={ctx} active="kisiler" />

      {isStaff ? (
        <div className="mt-6 grid gap-6 xl:grid-cols-[300px_1fr]">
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
        <p className="mt-6 rounded-2xl border border-line bg-white p-6 text-muted">
          Bu topluluğun üyesisin. Kişi yönetimi kurucu, yönetici ve moderatörlere açıktır.
        </p>
      )}
    </>
  );
}
