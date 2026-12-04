// src/app/panel/layout.tsx
import { Suspense } from 'react';
import { DashboardShell, ShellSkeleton, type ShellGroup, type ShellItem } from '@/components/dashboard/shell';
import { requireUser } from '@/lib/auth';
import { STAFF_ROLES } from '@/lib/domain';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export default function PanelLayout({ children }: LayoutProps<'/panel'>) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <PanelShell>{children}</PanelShell>
    </Suspense>
  );
}

/**
 * One shell, three roles: platform admin (gets a Yönetim shortcut), topluluk kurucusu / ekip
 * (manages own communities) and üye (joined communities only). Role is derived, never stored client-side.
 */
async function PanelShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser('/panel');
  const supabase = await createSupabaseServerClient();
  const [{ data: memberships }, { data: isAdmin }, { count: unread }] = await Promise.all([
    supabase
      .from('community_members')
      .select('role, communities(slug, name)')
      .eq('user_id', user.id)
      .order('joined_at', { ascending: false }),
    supabase.rpc('is_platform_admin'),
    supabase.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null),
  ]);

  const rows = (memberships ?? []).filter((m) => m.communities !== null);
  const managed: ShellItem[] = rows
    .filter((m) => STAFF_ROLES.includes(m.role))
    .map((m) => ({ href: `/panel/${m.communities!.slug}`, label: m.communities!.name, icon: 'users' }));
  const joined: ShellItem[] = rows
    .filter((m) => !STAFF_ROLES.includes(m.role))
    .map((m) => ({ href: `/c/${m.communities!.slug}`, label: m.communities!.name, icon: 'heart' }));

  const roleLabel = isAdmin ? 'Platform admini' : rows.some((m) => m.role === 'owner') ? 'Topluluk kurucusu' : 'Üye';

  const groups: ShellGroup[] = [
    {
      label: 'Genel',
      items: [
        { href: '/panel', label: 'Özet', icon: 'grid', exact: true },
        { href: '/panel/bildirimler', label: 'Bildirimler', icon: 'bell', badge: unread || null },
        { href: '/panel/hesap', label: 'Hesap ayarları', icon: 'settings' },
      ],
    },
    ...(managed.length ? [{ label: 'Yönettiğim topluluklar', items: managed }] : []),
    ...(joined.length ? [{ label: 'Üye olduklarım', items: joined }] : []),
    {
      label: 'Keşfet',
      items: [
        { href: '/', label: 'Topluluk akışı', icon: 'compass', exact: true },
        { href: '/harita', label: 'Harita', icon: 'map' },
        { href: '/linkler', label: 'Topluluğa katıl', icon: 'link' },
      ],
    },
    {
      label: 'Güvenlik',
      items: [
        { href: '/kurallar', label: 'Kurallar ve destek', icon: 'book' },
        { href: '/sikayet', label: 'Şikayet et', icon: 'shield' },
      ],
    },
    ...(isAdmin ? [{ label: 'Yönetim', items: [{ href: '/yonetim', label: 'Yönetim paneli', icon: 'settings' } as ShellItem] }] : []),
  ];

  return (
    <DashboardShell title="Panel" roleLabel={roleLabel} email={user.email} groups={groups}>
      {children}
    </DashboardShell>
  );
}
