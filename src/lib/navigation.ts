// src/lib/navigation.ts

/** Primary navigation: kept to three destinations on purpose (everything else lives in the footer). */
export const NAV_LINKS = [
  { href: '/', label: 'Keşfet' },
  { href: '/harita', label: 'Harita' },
  { href: '/raporlar', label: 'Raporlar' },
] as const;

export const BOTTOM_NAV = [
  { href: '/', label: 'Keşfet', icon: 'compass' },
  { href: '/harita', label: 'Harita', icon: 'map' },
  { href: '/raporlar', label: 'Raporlar', icon: 'chart' },
  { href: '/panel', label: 'Panel', icon: 'grid' },
] as const;

export const FOOTER_LINKS = [
  { href: '/hakkimizda', label: 'Hakkımızda' },
  { href: '/sss', label: 'SSS' },
  { href: '/linkler', label: 'Tüm linkler' },
  { href: '/iletisim', label: 'İletişim' },
  { href: '/emegi-gecenler', label: 'Emeği geçenler' },
  { href: '/kvkk', label: 'KVKK' },
] as const;

export type IconName = (typeof BOTTOM_NAV)[number]['icon'];

export function isActivePath(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}
