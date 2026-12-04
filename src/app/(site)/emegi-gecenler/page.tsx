// src/app/emegi-gecenler/page.tsx
import type { Metadata } from 'next';
import { ContentPage } from '@/components/content-page';
import { GITHUB_URL } from '@/lib/site';

export const metadata: Metadata = { title: 'Emeği geçenler' };

const TEAM = [{ name: 'Hüseyin Bayer', role: 'Kurucu, ürün ve geliştirme · IZM Game Studios' }];

const OPEN_SOURCE = [
  { name: 'OpenStreetMap', note: 'Harita verileri © OpenStreetMap katkıcıları, ODbL lisansı', href: 'https://www.openstreetmap.org/copyright' },
  { name: 'Leaflet', note: 'Etkileşimli harita kütüphanesi, BSD-2-Clause', href: 'https://leafletjs.com' },
  { name: 'Next.js ve React', note: 'Uygulama çatısı, MIT', href: 'https://nextjs.org' },
  { name: 'Supabase ve PostgreSQL', note: 'Veritabanı, kimlik doğrulama, satır bazlı güvenlik', href: 'https://supabase.com' },
  { name: 'Tailwind CSS', note: 'Arayüz stilleri, MIT', href: 'https://tailwindcss.com' },
  { name: 'node-qrcode', note: 'QR kod üretimi, MIT', href: 'https://github.com/soldair/node-qrcode' },
  { name: 'Zod', note: 'Form ve veri doğrulama, MIT', href: 'https://zod.dev' },
  { name: 'PGlite', note: 'Veritabanı testleri için tarayıcıda/Node’da Postgres', href: 'https://pglite.dev' },
];

export default function CreditsPage() {
  return (
    <ContentPage title="Emeği geçenler" lead="Topluluk Kur birçok kişinin ve açık kaynak projenin emeği üzerine kurulu.">
      <h2>Ekip</h2>
      <ul className="space-y-2">
        {TEAM.map((person) => (
          <li key={person.name} className="rounded-2xl border border-line bg-white p-4">
            <p className="font-semibold">{person.name}</p>
            <p className="text-sm text-muted">{person.role}</p>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">
        Pilot kohortlardaki kurucular ve mentorlar katkı verdikçe burada yer alacak. Katkı vermek istersen{' '}
        <a href={GITHUB_URL}>GitHub</a> üzerinden issue veya pull request açabilirsin.
      </p>

      <h2>Açık kaynak teşekkürleri</h2>
      <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
        {OPEN_SOURCE.map((item) => (
          <li key={item.name} className="p-4">
            <a href={item.href} target="_blank" rel="noopener noreferrer" className="font-semibold">
              {item.name}
            </a>
            <p className="text-sm text-muted">{item.note}</p>
          </li>
        ))}
      </ul>
    </ContentPage>
  );
}
