// src/app/(site)/kurallar/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { ContentPage } from '@/components/content-page';
import { HELP_RESOURCES, PLATFORM_DISCLAIMER } from '@/lib/safety';
import { CONTACT_EMAIL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Kurallar, sorumluluk ve destek',
  description: 'Topluluk Kur aracı platformdur. Para/bağış isteme, taciz, ırkçılık ve zorbalığa izin vermeyiz. Şikayet ve resmi destek kanalları.',
};

const NOT_ALLOWED = [
  'Katılımcılardan para, bağış, aidat ya da “katılım ücreti” istemek',
  'Taciz, ısrarlı mesaj, cinsel içerikli yaklaşım',
  'Irkçılık, nefret söylemi, ayrımcılık',
  'Zorbalık, tehdit, aşağılama, ifşa',
  'Dolandırıcılık, sahte kurum veya kişi taklidi',
  'Çocukların güvenliğini riske atan her türlü davranış',
];

export default function RulesPage() {
  return (
    <ContentPage title="Kurallar, sorumluluk ve destek" lead="Mağdur olmanı istemeyiz. Bir sorun yaşarsan bize ve resmi kurumlara nasıl ulaşacağın burada.">
      <section className="rounded-2xl border border-brand-100 bg-brand-50 p-5">
        <h2 className="!mt-0">Biz aracı platformuz</h2>
        <p>{PLATFORM_DISCLAIMER}</p>
        <p className="mt-2">
          Topluluk Kur yeni kurulan toplulukların faaliyetlerinden sorumlu değildir. Turuncu <strong>Onaylı</strong> rozeti,
          topluluğun kimliğini ve iletişim kanallarını kontrol ettiğimizi gösterir; topluluğun her etkinliğini garanti etmez.
        </p>
      </section>

      <section>
        <h2>Bunları yapmayız, yapanlara izin vermeyiz</h2>
        <ul className="list-disc space-y-1 pl-5">
          {NOT_ALLOWED.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-3">
          Topluluk Kur ve topluluklar sizden hiçbir zaman para veya bağış istemez. Böyle bir talep gelirse ödeme yapma ve bize
          bildir. Kuralları çiğneyen toplulukları gizler, linklerini kaldırır, hesaplarını kapatırız.
        </p>
      </section>

      <section>
        <h2>Şikayet et</h2>
        <p>
          Şikayet formu 7/24 açıktır; bildirimler doğrudan yönetim ekibine düşer ve en kısa sürede incelenir. İstersen adını
          vermeden bildirebilirsin.
        </p>
        <p className="mt-3 flex flex-wrap gap-3">
          <Link href="/sikayet" className="!no-underline rounded-xl bg-brand-600 px-4 py-2 font-semibold !text-white">
            Şikayet formunu aç
          </Link>
          <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Topluluk Kur şikayet')}`}>{CONTACT_EMAIL}</a>
        </p>
      </section>

      <section>
        <h2>Resmi destek kanalları</h2>
        <p>
          Can güvenliğin tehlikedeyse bizi beklemeden <strong>112</strong>’yi ara. Suç teşkil eden durumlarda resmi kurumlara
          başvurma hakkın her zaman saklıdır; başvurunda ihtiyaç duyacağın kayıtları (şikayet tarihi, topluluk adresi) sana
          iletmeye hazırız.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {HELP_RESOURCES.map((r) => (
            <li key={r.name} className="rounded-2xl border border-line bg-white p-4">
              <p className="font-semibold">{r.name}</p>
              <a href={r.href} target={r.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="text-sm font-semibold">
                {r.contact}
              </a>
              <p className="mt-1 text-sm text-muted">{r.note}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Topluluk kurucuları için</h2>
        <p>
          Kurucular, kendi topluluklarına katılım ölçeğine (2–1024 kişi) uygun bir gönüllü katılım feragatnamesi ve açık rıza
          metni ekleyebilir. Feragatname, kurucunun bu kurallara uyma yükümlülüğünü ortadan kaldırmaz.
        </p>
      </section>
    </ContentPage>
  );
}
