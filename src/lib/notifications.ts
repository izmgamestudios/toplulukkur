// src/lib/notifications.ts
import 'server-only';
import type { NotificationRow } from './database.types';
import { createSupabaseServerClient } from './supabase/server';

export type NotificationItem = Pick<NotificationRow, 'id' | 'kind' | 'title' | 'body' | 'href' | 'read_at' | 'created_at'>;

/** Latest notifications + unread count for the signed-in user (RLS: own rows only). */
export async function loadNotifications(limit = 8): Promise<{ items: NotificationItem[]; unread: number }> {
  const supabase = await createSupabaseServerClient();
  const [list, unread] = await Promise.all([
    supabase.from('notifications').select('id, kind, title, body, href, read_at, created_at').order('created_at', { ascending: false }).limit(limit),
    supabase.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null),
  ]);
  if (list.error) console.error('[loadNotifications]', list.error.code, list.error.message);
  return { items: list.data ?? [], unread: unread.count ?? 0 };
}

const KIND_ICON: Record<string, string> = {
  community_pending: '🕓',
  community_submitted: '📝',
  community_approved: '✅',
  community_rejected: '⛔',
  community_verified: '🏅',
  join_request: '🙋',
  member_joined: '👋',
  welcome: '🎉',
  link_pending: '🔗',
  link_approved: '✅',
  link_rejected: '⛔',
  event_created: '📅',
  report_open: '🚩',
};

export const notificationIcon = (kind: string) => KIND_ICON[kind] ?? '🔔';
