// src/lib/navigation.ts

export type NavItem = { href: string; title: string; description: string };
export type NavGroup = { key: string; label: string; intro: string; items: NavItem[] };

export const MEGA_MENU: NavGroup[] = [
  {
    key: 'platform',
    label: 'Platform',
    intro: 'Topluluğunu tek panelden yönet: kişiler, etkinlikler, linkler ve QR.',
    items: [
      { href: '/panel', title: 'Kurucu paneli', description: 'Toplulukların, XP’n ve seviyen' },
      { href: '/#ozellikler', title: 'Kişi panosu', description: 'Hedef kitleden ekibe 7 aşamalı yaşam döngüsü' },
      { href: '/#ozellikler', title: 'Etkinlik ve haftalık seri', description: 'Yoklama al, ritmini sürdür' },
      { href: '/#ozellikler', title: 'Linkler ve QR', description: 'Onaylı gruplar, takipli linkler, QR ile katılım' },
    ],
  },
  {
    key: 'kesfet',
    label: 'Keşfet',
    intro: 'Yakınındaki ya da dünyanın öbür ucundaki toplulukları bul.',
    items: [
      { href: '/raporlar', title: 'Sivil toplum raporu', description: 'Dernek, vakıf ve STK sayıları, il dağılımı, envanter' },
      { href: '/harita', title: 'Topluluk haritası', description: 'OpenStreetMap üzerinde yerel buluşma noktaları' },
      { href: '/linkler?kapsam=local', title: 'Yerel topluluklar', description: 'Şehrindeki gruplar ve başvurular' },
      { href: '/linkler?kapsam=national', title: 'Ulusal topluluklar', description: 'Ülke çapındaki kanallar' },
      { href: '/linkler?kapsam=international', title: 'Uluslararası', description: 'Sınır tanımayan topluluklar' },
      { href: '/raporlar#envanter', title: 'STK envanteri', description: '78 kuruluş, tema ve statüye göre aranabilir' },
    ],
  },
  {
    key: 'ogren',
    label: 'Öğren',
    intro: 'Topluluk kurmayı, kendi topluluğunu kurarak öğren.',
    items: [
      { href: '/#yolculuk', title: 'Kurucu Kampı', description: '8 haftada yaşayan bir topluluk' },
      { href: '/#seviyeler', title: 'Seviyeler ve XP', description: 'Kıvılcım’dan Kurucu Usta’ya' },
      { href: '/sss', title: 'Sık sorulan sorular', description: 'Linkler, onay, KVKK, ücretler' },
    ],
  },
  {
    key: 'hakkinda',
    label: 'Hakkında',
    intro: 'Topluluk Kur’u kim, neden yapıyor?',
    items: [
      { href: '/hakkimizda', title: 'Hakkımızda', description: 'Vizyon ve ilkeler' },
      { href: '/emegi-gecenler', title: 'Emeği geçenler', description: 'Ekip ve açık kaynak teşekkürleri' },
      { href: '/iletisim', title: 'İletişim', description: 'Bize ulaş' },
      { href: '/kvkk', title: 'KVKK aydınlatma metni', description: 'Kişisel verilerin nasıl işlenir' },
    ],
  },
];

export const BOTTOM_NAV = [
  { href: '/', label: 'Ana sayfa', icon: 'home' },
  { href: '/linkler', label: 'Keşfet', icon: 'compass' },
  { href: '/harita', label: 'Harita', icon: 'map' },
  { href: '/panel', label: 'Panel', icon: 'grid' },
] as const;

export type IconName = (typeof BOTTOM_NAV)[number]['icon'] | 'menu' | 'close' | 'chevron';

export function isActivePath(pathname: string, href: string): boolean {
  const path = href.split(/[?#]/)[0] || '/';
  if (path === '/') return pathname === '/';
  return pathname === path || pathname.startsWith(`${path}/`);
}
