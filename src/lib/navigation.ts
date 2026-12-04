// src/lib/navigation.ts

export const ICON_NAMES = [
  'compass', 'map', 'chart', 'grid', 'users', 'calendar', 'link', 'qr', 'book', 'star', 'globe', 'pin', 'heart', 'home',
  // dashboard-only icons (not selectable for menu items)
  'shield', 'settings', 'logout', 'search', 'menu', 'close', 'chevron', 'download', 'eye', 'image', 'bell', 'user',
] as const;
export type IconName = (typeof ICON_NAMES)[number];

/** Icons an admin can pick for a mega-menu item (mirrors the CHECK on public.nav_items.icon). */
export const MENU_ICONS = ['compass', 'map', 'chart', 'grid', 'users', 'calendar', 'link', 'qr', 'book', 'star', 'globe', 'pin', 'heart', 'home'] as const;
export type MenuIcon = (typeof MENU_ICONS)[number];

export type NavItem = {
  id: string;
  group_label: string;
  title: string;
  description: string | null;
  href: string;
  icon: MenuIcon | null;
  image_url: string | null;
};

/** Used before the database is connected and as the instant fallback while menu items load. */
export const DEFAULT_NAV_ITEMS: NavItem[] = [
  { id: 'd1', group_label: 'Keşfet', title: 'Topluluk haritası', description: 'Yakınındaki buluşma noktaları', href: '/harita', icon: 'map', image_url: null },
  { id: 'd2', group_label: 'Keşfet', title: 'Yerel topluluklar', description: 'Şehrindeki gruplar', href: '/linkler?kapsam=local', icon: 'pin', image_url: null },
  { id: 'd3', group_label: 'Keşfet', title: 'Ulusal topluluklar', description: 'Ülke çapındaki kanallar', href: '/linkler?kapsam=national', icon: 'compass', image_url: null },
  { id: 'd4', group_label: 'Keşfet', title: 'Uluslararası', description: 'Sınır tanımayan topluluklar', href: '/linkler?kapsam=international', icon: 'globe', image_url: null },
  { id: 'd5', group_label: 'Öğren', title: 'Sivil toplum raporu', description: 'Dernek, vakıf ve STK verileri', href: '/raporlar', icon: 'chart', image_url: null },
  { id: 'd6', group_label: 'Öğren', title: 'Nasıl çalışır?', description: 'Kurucu Kampı ve seviyeler', href: '/hakkimizda', icon: 'book', image_url: null },
  { id: 'd8', group_label: 'Girişimler', title: 'Müşteri topluluğu', description: 'Satış sonrası destek ve sadakat', href: '/girisimler', icon: 'heart', image_url: null },
  { id: 'd9', group_label: 'Öğren', title: 'Açık STK verisi', description: 'Dernek ve vakıf listesi (MIT)', href: '/acik-veri', icon: 'globe', image_url: null },
  { id: 'd7', group_label: 'Öğren', title: 'Sık sorulan sorular', description: 'Linkler, QR, KVKK', href: '/sss', icon: 'star', image_url: null },
];

/** Primary links next to the mega menu (kept short on purpose). */
export const NAV_LINKS = [
  { href: '/harita', label: 'Harita' },
  { href: '/girisimler', label: 'Girişimler' },
  { href: '/raporlar', label: 'Raporlar' },
] as const;

/** Mobile bottom bar: the two core actions (Katıl, Kur) sit in the middle; Kur is the raised primary. */
export const BOTTOM_NAV = [
  { href: '/', label: 'Keşfet', icon: 'compass' },
  { href: '/linkler', label: 'Katıl', icon: 'heart', emphasis: 'join' },
  { href: '/panel#topluluk-kur', label: 'Kur', icon: 'users', emphasis: 'primary' },
  { href: '/harita', label: 'Harita', icon: 'map' },
  { href: '/panel', label: 'Panel', icon: 'grid' },
] as const satisfies readonly { href: string; label: string; icon: IconName; emphasis?: 'join' | 'primary' }[];

export const FOOTER_LINKS = [
  { href: '/hakkimizda', label: 'Hakkımızda' },
  { href: '/sss', label: 'SSS' },
  { href: '/linkler', label: 'Topluluğa katıl' },
  { href: '/girisimler', label: 'Girişimler' },
  { href: '/acik-veri', label: 'Açık veri' },
  { href: '/kurallar', label: 'Kurallar ve destek' },
  { href: '/sikayet', label: 'Şikayet et' },
  { href: '/iletisim', label: 'İletişim' },
  { href: '/emegi-gecenler', label: 'Emeği geçenler' },
  { href: '/kvkk', label: 'KVKK' },
] as const;

export function isActivePath(pathname: string, href: string): boolean {
  const path = href.split(/[?#]/)[0] || '/';
  if (path === '/') return pathname === '/';
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function groupNavItems(items: NavItem[]): { label: string; items: NavItem[] }[] {
  const groups = new Map<string, NavItem[]>();
  for (const item of items) groups.set(item.group_label, [...(groups.get(item.group_label) ?? []), item]);
  return [...groups].map(([label, list]) => ({ label, items: list }));
}
