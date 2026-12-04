// src/components/nav/account-area.tsx
import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { loadNotifications, notificationIcon } from '@/lib/notifications';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatDateTime } from '@/lib/time';
import { NotificationBell, UserMenu } from './account-menu';

/** Header right side: guests see CTA + giriş; signed-in users see the bell and the profile menu. */
export async function AccountArea() {
  const user = await getCurrentUser();
  if (!user) return <GuestActions />;

  const supabase = await createSupabaseServerClient();
  const [{ items, unread }, { data: isAdmin }, { count: owned }] = await Promise.all([
    loadNotifications(8),
    supabase.rpc('is_platform_admin'),
    supabase.from('community_members').select('community_id', { count: 'exact', head: true }).eq('user_id', user.id).eq('role', 'owner'),
  ]);

  const roleLabel = isAdmin ? 'Platform admini' : owned ? 'Topluluk kurucusu' : 'Üye';

  return (
    <div className="flex items-center gap-2">
      <NotificationBell
        unread={unread}
        items={items.map((n) => ({
          id: n.id,
          icon: notificationIcon(n.kind),
          title: n.title,
          body: n.body,
          href: n.href,
          when: formatDateTime(n.created_at),
          unread: n.read_at === null,
        }))}
      />
      <UserMenu email={user.email} roleLabel={roleLabel} isAdmin={Boolean(isAdmin)} />
    </div>
  );
}

export function GuestActions() {
  return (
    <div className="flex items-center gap-2">
      <Link href="/giris" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-muted hover:text-ink sm:block">
        Giriş yap
      </Link>
      <Link href="/panel" className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700">
        Topluluğunu kur
      </Link>
    </div>
  );
}
