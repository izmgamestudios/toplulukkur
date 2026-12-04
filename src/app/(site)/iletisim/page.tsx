// src/app/(site)/iletisim/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { ContentPage } from '@/components/content-page';
import { CONTACT_EMAIL, FACEBOOK_URL, GITHUB_URL, INSTAGRAM_URL, LINKEDIN_PAGE_URL, LINKEDIN_URL, NONPROFIT_NOTE, PHONE_DISPLAY, PHONE_TEL } from '@/lib/site';

export const metadata: Metadata = { title: 'İletişim' };

const CHANNELS = [
  {
    title: 'E-posta',
    body: 'Pilot kohort başvurusu, iş birliği ve basın için.',
    href: `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Topluluk Kur')}`,
    cta: CONTACT_EMAIL,
  },
  {
    title: 'Telefon',
    body: 'Hafta içi gündüz saatlerinde arayabilirsin. Acil durumlarda önce 112’yi ara.',
    href: PHONE_TEL,
    cta: PHONE_DISPLAY,
  },
  {
    title: 'Instagram',
    body: 'Duyurular, topluluk hikâyeleri ve etkinlikler için takip et.',
    href: INSTAGRAM_URL,
    cta: '@toplulukkur',
  },
  {
    title: 'Facebook',
    body: 'Topluluk Kur sayfasını takip et, duyuruları ve etkinlikleri kaçırma.',
    href: FACEBOOK_URL,
    cta: 'Topluluk Kur Facebook sayfası',
  },
  {
    title: 'LinkedIn sayfası',
    body: 'Topluluk Kur vitrin sayfasını takip et; iş birlikleri ve gönüllülük duyuruları burada.',
    href: LINKEDIN_PAGE_URL,
    cta: 'linkedin.com/showcase/toplulukkur',
  },
  {
    title: 'LinkedIn',
    body: 'Kurucu Hüseyin Bayer ile iş birliği ve gönüllülük için bağlantı kur.',
    href: LINKEDIN_URL,
    cta: 'linkedin.com/in/huseyin-bayer-izmgamestudios',
  },
  {
    title: 'Hata bildirimi ve öneri',
    body: 'Bir hata mı buldun ya da bir özellik mi istiyorsun? GitHub’da issue aç.',
    href: `${GITHUB_URL}/issues/new`,
    cta: 'GitHub’da issue aç',
  },
];

export default function ContactPage() {
  return (
    <ContentPage title="İletişim" lead="Sorun, önerin ya da pilot kohorta katılmak mı istiyorsun? Bize yaz.">
      <p className="rounded-2xl border border-brand-100 bg-brand-50 p-4 text-sm">
        <strong>{NONPROFIT_NOTE}</strong> Topluluklar adına para veya bağış toplamayız; gönüllü emekle ve açık kaynakla ilerliyoruz.
      </p>
      <ul className="grid gap-4 sm:grid-cols-2">
        {CHANNELS.map((channel) => (
          <li key={channel.title} className="rounded-2xl border border-line bg-white p-5">
            <p className="font-semibold">{channel.title}</p>
            <p className="mt-1 text-sm text-muted">{channel.body}</p>
            <a
              href={channel.href}
              target={channel.href.startsWith('http') ? '_blank' : undefined}
              rel={channel.href.startsWith('http') ? 'noopener noreferrer' : undefined}
              className="mt-3 inline-block break-all font-semibold"
            >
              {channel.cta}
            </a>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">
        Genellikle 2 iş günü içinde dönüyoruz. Sorunun cevabı belki <Link href="/sss">Sık sorulan sorular</Link>{' '}
        sayfasındadır. Kişisel verilerini sildirmek için de bu adrese yazabilirsin (<Link href="/kvkk">KVKK</Link>).
      </p>
    </ContentPage>
  );
}
