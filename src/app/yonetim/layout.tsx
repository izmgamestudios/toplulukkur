// src/app/yonetim/layout.tsx
import { Suspense } from 'react';
import { DashboardShell, ShellSkeleton, type ShellGroup } from '@/components/dashboard/shell';
import { requireAdmin } from './admin-context';

export default function AdminLayout({ children }: LayoutProps<'/yonetim'>) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, supabase } = await requireAdmin('/yonetim');

  const [links, reports, hidden, pending, unread] = await Promise.all([
    supabase.from('community_links').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('reports').select('id', { count: 'exact', head: true }).in('status', ['open', 'reviewing']),
    supabase.from('community_posts').select('id', { count: 'exact', head: true }).eq('status', 'hidden'),
    supabase.from('communities').select('id', { count: 'exact', head: true }).eq('approval_status', 'pending'),
    supabase.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null),
  ]);

  const groups: ShellGroup[] = [
    {
      label: 'Genel',
      items: [
        { href: '/yonetim', label: 'Genel bakış', icon: 'grid', exact: true },
        { href: '/yonetim/sikayetler', label: 'Şikayetler', icon: 'shield', badge: reports.count || null },
        { href: '/raporlar', label: 'STK raporu', icon: 'chart' },
      ],
    },
    {
      label: 'Topluluk',
      items: [
        { href: '/yonetim/topluluklar', label: 'Topluluklar', icon: 'users', badge: pending.count ? `${pending.count} onay` : null },
        { href: '/yonetim/uyeler', label: 'Üyeler ve roller', icon: 'user' },
        { href: '/yonetim/icerik', label: 'İçerik ve galeri', icon: 'image', badge: hidden.count ? `${hidden.count} gizli` : null },
        { href: '/yonetim/linkler', label: 'Link onayları', icon: 'link', badge: links.count || null },
      ],
    },
    {
      label: 'Site',
      items: [
        { href: '/yonetim/akis', label: 'Akış gönderileri', icon: 'image' },
        { href: '/yonetim/reklamlar', label: 'Sponsor alanları', icon: 'link' },
        { href: '/yonetim/menu', label: 'Mega menü', icon: 'compass' },
        { href: '/harita', label: 'Harita', icon: 'map' },
        { href: '/kurallar', label: 'Kurallar ve sorumluluk', icon: 'book' },
      ],
    },
    {
      label: 'Hesap',
      items: [
        { href: '/panel', label: 'Kendi panelim', icon: 'home' },
        { href: '/panel/bildirimler', label: 'Bildirimler', icon: 'bell', badge: unread.count || null },
        { href: '/panel/hesap', label: 'Hesap ayarları', icon: 'settings' },
      ],
    },
  ];

  return (
    <DashboardShell title="Yönetim" roleLabel="Platform admini" email={user.email} groups={groups}>
      {children}
    </DashboardShell>
  );
}
