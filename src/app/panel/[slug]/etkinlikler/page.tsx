// src/app/panel/[slug]/etkinlikler/page.tsx
import type { Metadata } from 'next';
import { Suspense } from 'react';
import type { EventMode } from '@/lib/database.types';
import { formatDateTime, splitByNow } from '@/lib/time';
import { getCommunityContext } from '../community-context';
import { CommunityHeader } from '../community-header';
import { deleteEvent, saveAttendance } from './actions';
import { CreateEventForm } from './create-event-form';

export const metadata: Metadata = { title: 'Etkinlikler' };

const MODE_LABELS: Record<EventMode, string> = {
  online: 'Çevrim içi',
  offline: 'Yüz yüze',
  hybrid: 'Hibrit',
};

export default function CommunityEventsPage({ params }: PageProps<'/panel/[slug]/etkinlikler'>) {
  return (
    <main className="mx-auto max-w-[1400px] px-4 py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
        <EventsTab params={params} />
      </Suspense>
    </main>
  );
}

async function EventsTab({ params }: { params: PageProps<'/panel/[slug]/etkinlikler'>['params'] }) {
  const { slug } = await params;
  const ctx = await getCommunityContext(slug, '/etkinlikler');
  const { supabase, community, isStaff } = ctx;

  const [eventsResult, contactsResult] = await Promise.all([
    supabase
      .from('events')
      .select('id, title, description, starts_at, mode, location, event_attendance(contact_id)')
      .eq('community_id', community.id)
      .order('starts_at', { ascending: false })
      .limit(60),
    isStaff
      ? supabase
          .from('contacts')
          .select('id, full_name')
          .eq('community_id', community.id)
          .order('full_name')
          .limit(500)
      : Promise.resolve({ data: [] as { id: string; full_name: string }[] }),
  ]);

  const { upcoming, past } = splitByNow(eventsResult.data ?? []);
  const contacts = contactsResult.data ?? [];

  return (
    <>
      <CommunityHeader ctx={ctx} active="etkinlikler" />

      <div className="mt-6 grid gap-6 lg:grid-cols-[340px_1fr]">
        {isStaff ? (
          <aside className="h-fit rounded-2xl border border-line bg-white p-5">
            <h2 className="font-semibold">Etkinlik ekle</h2>
            <p className="mb-4 mt-1 text-sm text-muted">
              Her hafta en az bir etkinlik haftalık serini büyütür. Mezuniyet için 4 haftalık seri gerekir.
            </p>
            <CreateEventForm slug={community.slug} />
          </aside>
        ) : null}

        <div className="space-y-8">
          <section aria-labelledby="upcoming">
            <h2 id="upcoming" className="text-lg font-semibold">
              Yaklaşan
            </h2>
            {upcoming.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Planlanmış etkinlik yok.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {upcoming.map((event) => (
                  <li key={event.id} className="rounded-2xl border border-line bg-white p-4">
                    <p className="text-sm font-medium text-brand-700">{formatDateTime(event.starts_at)}</p>
                    <p className="font-semibold">{event.title}</p>
                    <p className="text-sm text-muted">
                      {MODE_LABELS[event.mode]}
                      {event.location ? ` · ${event.location}` : ''}
                    </p>
                    {isStaff ? (
                      <form action={deleteEvent} className="mt-2">
                        <input type="hidden" name="eventId" value={event.id} />
                        <button type="submit" className="text-xs text-red-700 hover:underline">
                          Sil
                        </button>
                      </form>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="past">
            <h2 id="past" className="text-lg font-semibold">
              Geçmiş etkinlikler ve yoklama
            </h2>
            {past.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Henüz geçmiş etkinlik yok.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {past.map((event) => {
                  const attended = new Set(event.event_attendance.map((row) => row.contact_id));
                  return (
                    <li key={event.id} className="rounded-2xl border border-line bg-white p-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <p className="text-sm text-muted">{formatDateTime(event.starts_at)}</p>
                          <p className="font-semibold">{event.title}</p>
                        </div>
                        <span className="rounded-full bg-canvas px-3 py-1 text-sm">{attended.size} katılımcı</span>
                      </div>

                      {isStaff ? (
                        <details className="mt-3">
                          <summary className="cursor-pointer text-sm font-medium text-brand-700">Yoklamayı düzenle</summary>
                          {contacts.length === 0 ? (
                            <p className="mt-2 text-sm text-muted">Önce Kişiler sekmesinden kişi ekle.</p>
                          ) : (
                            <form action={saveAttendance} className="mt-3">
                              <input type="hidden" name="eventId" value={event.id} />
                              <fieldset className="grid max-h-72 gap-1 overflow-y-auto rounded-xl border border-line p-3 sm:grid-cols-2">
                                <legend className="sr-only">Katılanlar</legend>
                                {contacts.map((contact) => (
                                  <label key={contact.id} className="flex items-center gap-2 text-sm">
                                    <input
                                      type="checkbox"
                                      name="contactId"
                                      value={contact.id}
                                      defaultChecked={attended.has(contact.id)}
                                    />
                                    <span className="truncate">{contact.full_name}</span>
                                  </label>
                                ))}
                              </fieldset>
                              <button
                                type="submit"
                                className="mt-3 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                              >
                                Yoklamayı kaydet (+2 XP / kişi)
                              </button>
                            </form>
                          )}
                        </details>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
