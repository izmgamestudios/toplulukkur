// src/components/site-footer.tsx
import Link from 'next/link';
import { CONTACT_EMAIL, GITHUB_URL } from '@/lib/site';

const COLUMNS = [
  {
    title: 'Platform',
    links: [
      { href: '/panel', label: 'Kurucu paneli' },
      { href: '/linkler', label: 'Link dizini' },
      { href: '/harita', label: 'Topluluk haritası' },
      { href: '/raporlar', label: 'Sivil toplum raporu' },
      { href: '/#yolculuk', label: 'Kurucu Kampı' },
    ],
  },
  {
    title: 'Hakkında',
    links: [
      { href: '/hakkimizda', label: 'Hakkımızda' },
      { href: '/emegi-gecenler', label: 'Emeği geçenler' },
      { href: '/sss', label: 'Sık sorulan sorular' },
      { href: '/iletisim', label: 'İletişim' },
    ],
  },
  {
    title: 'Yasal',
    links: [
      { href: '/kvkk', label: 'KVKK aydınlatma metni' },
      { href: '/sss#linkler', label: 'Link onay kuralları' },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span aria-hidden="true" className="grid size-8 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">
              TK
            </span>
            Topluluk Kur
          </Link>
          <p className="mt-3 max-w-xs text-sm text-muted">
            Topluluk kurmayı öğreten topluluk. Her katılımcı kendi topluluğunu kurar; mezun olan mentor olur.
          </p>
          <p className="mt-4 text-sm">
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-brand-700 underline">
              {CONTACT_EMAIL}
            </a>
          </p>
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="text-sm font-semibold">{column.title}</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="hover:text-ink">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted sm:flex-row sm:justify-between">
          <span>© 2026 Topluluk Kur · IZM Game Studios, Sakarya</span>
          <span>
            Harita verileri © OpenStreetMap katkıcıları ·{' '}
            <a href={GITHUB_URL} className="underline hover:text-ink">
              GitHub
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
