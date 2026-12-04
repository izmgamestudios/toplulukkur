// src/app/panel/bildirimler/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { markAllNotificationsRead } from '@/app/actions';
import { PageHeader } from '@/components/dashboard/shell';
import { requireUser } from '@/lib/auth';
import { notificationIcon } from '@/lib/notifications';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatDateTime } from '@/lib/time';

export const metadata: Metadata = { title: 'Bildirimler', robots: { index: false } };

export default function NotificationsPage() {
  return (
    <div className="max-w-3xl">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
        <Notifications />
      </Suspense>
    </div>
  );
}

async function Notifications() {
  await requireUser('/panel/bildirimler');
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('notifications')
    .select('id, kind, title, body, href, read_at, created_at')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) console.error('[Notifications]', error.code, error.message);
  const items = data ?? [];
  const unread = items.filter((n) => n.read_at === null).length;

  return (
    <>
      <PageHeader
        title="Bildirimler"
        subtitle={unread > 0 ? `${unread} okunmamış bildirim` : 'Hepsi okundu'}
        actions={
          unread > 0 ? (
            <form action={markAllNotificationsRead}>
              <button type="submit" className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold hover:bg-canvas">
                Tümünü okundu say
              </button>
            </form>
          ) : null
        }
      />
      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-muted">
          Henüz bildirimin yok. Topluluğuna başvuru, yeni üye, onay ve etkinlik haberleri burada görünecek.
        </p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {items.map((n) => {
            const inner = (
              <>
                <span aria-hidden="true" className="text-xl leading-none">
                  {notificationIcon(n.kind)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block ${n.read_at ? '' : 'font-semibold'}`}>{n.title}</span>
                  {n.body ? <span className="block text-sm text-muted">{n.body}</span> : null}
                  <span className="block text-xs text-muted">{formatDateTime(n.created_at)}</span>
                </span>
                {n.read_at ? null : <span aria-label="Okunmamış" className="mt-2 size-2 shrink-0 rounded-full bg-brand-600" />}
              </>
            );
            return (
              <li key={n.id}>
                {n.href ? (
                  <Link href={n.href} className="flex gap-3 px-4 py-3 hover:bg-canvas">
                    {inner}
                  </Link>
                ) : (
                  <div className="flex gap-3 px-4 py-3">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
