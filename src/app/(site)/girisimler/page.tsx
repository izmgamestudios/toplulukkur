// src/app/(site)/girisimler/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { NONPROFIT_NOTE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Girişimler için müşteri topluluğu',
  description:
    'Ürün veya hizmet satıyorsan satış sonrası destek, müşteri hizmetleri ve çağrı merkezinin yanına bir müşteri topluluğu kur. Ücretsiz başla.',
};

const SHIFTS = [
  { from: 'Çağrı merkezinde tek tek cevaplanan aynı sorular', to: 'Müşterilerin birbirine yardım ettiği, aranabilir bir soru-cevap ortamı' },
  { from: 'Satıştan sonra kopan iletişim', to: 'Etkinlik, duyuru ve kullanıcı buluşmalarıyla süren bir ilişki' },
  { from: 'Dağınık şikayet ve öneriler', to: 'Tek panoda toplanan, aşamalara ayrılmış geri bildirim' },
  { from: 'Reklama bağımlı büyüme', to: 'Memnun müşterilerin elçiye dönüştüğü, tavsiyeyle büyüme' },
];

const STEPS = [
  {
    title: 'Topluluğunu aç',
    body: 'Girişiminin adıyla ücretsiz bir topluluk aç. Ekibimiz kısa bir incelemeden sonra yayına alır.',
  },
  {
    title: 'Kanallarını bağla',
    body: 'Web sitesi, destek e-postası, telefon, WhatsApp/Telegram grubu, Discord, Instagram ve LinkedIn’i tek sayfada, ikonlarıyla göster.',
  },
  {
    title: 'Müşterini aşamalarıyla yönet',
    body: 'Kişi panosunda herkes tek kayıt: hedef kitle → üye → aktif üye → müşteri → danışan → ekip. Kim hangi aşamada, bir bakışta gör.',
  },
  {
    title: 'Satış sonrası buluşmalar düzenle',
    body: 'Ürün tanıtımı, kullanıcı eğitimi, soru-cevap oturumu: etkinlik aç, yoklama al, haftalık serini koru.',
  },
  {
    title: 'Elçilerini büyüt',
    body: 'En aktif müşterilerini moderatör yap; topluluk büyüdükçe destek yükü azalır, güven artar.',
  },
];

const USE_CASES = [
  ['Yazılım / SaaS', 'Kullanıcı grubu, özellik istekleri, beta test topluluğu'],
  ['E-ticaret ve marka', 'Ürün kullanım ipuçları, sadakat kulübü, kullanıcı içerikleri'],
  ['Hizmet ve danışmanlık', 'Danışan topluluğu, grup seansları, mezun ağı'],
  ['Eğitim ve kurs', 'Öğrenci ve mezun topluluğu, çalışma grupları'],
  ['Yerel işletme', 'Mahalle müdavimleri, etkinlik ve kampanya duyuruları'],
  ['Kooperatif ve üretici', 'Üye ve alıcı topluluğu, ortak sipariş ve şeffaflık'],
] as const;

export default function VenturesPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <section className="rounded-3xl bg-ink px-6 py-12 text-white md:px-12">
        <p className="text-sm font-semibold uppercase tracking-wider text-brand-500">Girişimler için</p>
        <h1 className="mt-2 max-w-3xl text-3xl font-bold tracking-tight md:text-4xl">
          Müşterinin de bir topluluğu olsun.
        </h1>
        <p className="mt-4 max-w-2xl text-white/80">
          Ürün ya da hizmet satıyorsan, satış bittiğinde ilişki yeni başlar. Müşteri hizmetleri ve çağrı merkezinin yanına
          bir <strong className="text-white">müşteri topluluğu</strong> kur: müşterilerin birbirine yardım etsin, geri bildirim
          tek yerde toplansın, memnun müşterilerin elçin olsun.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/panel#topluluk-kur" className="rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white hover:bg-brand-700">
            Girişimimin topluluğunu kur
          </Link>
          <Link href="/linkler" className="rounded-xl border border-white/30 px-5 py-3 font-semibold text-white hover:bg-white/10">
            Örnek toplulukları gör
          </Link>
        </div>
        <p className="mt-4 text-xs text-white/60">{NONPROFIT_NOTE} Başlangıç ücretsiz; komisyon almayız.</p>
      </section>

      <section aria-labelledby="shift" className="mt-12">
        <h2 id="shift" className="text-2xl font-bold tracking-tight">Destek yükünden topluluk gücüne</h2>
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {SHIFTS.map((s) => (
            <li key={s.from} className="rounded-2xl border border-line bg-white p-5">
              <p className="text-sm text-muted line-through decoration-brand-500/60">{s.from}</p>
              <p className="mt-2 font-semibold">→ {s.to}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="steps" className="mt-12">
        <h2 id="steps" className="text-2xl font-bold tracking-tight">5 adımda müşteri topluluğu</h2>
        <ol className="mt-6 space-y-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4 rounded-2xl border border-line bg-white p-5">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-600 font-bold text-white">{i + 1}</span>
              <span>
                <span className="block font-semibold">{s.title}</span>
                <span className="mt-1 block text-sm text-muted">{s.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="cases" className="mt-12">
        <h2 id="cases" className="text-2xl font-bold tracking-tight">Kimler için?</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {USE_CASES.map(([title, body]) => (
            <li key={title} className="rounded-2xl border border-line bg-white p-5">
              <p className="font-semibold">{title}</p>
              <p className="mt-1 text-sm text-muted">{body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 rounded-3xl border border-brand-100 bg-brand-50 p-6 md:p-8">
        <h2 className="text-xl font-bold">Topluluk bir pazarlama kanalı değil, bir sözdür.</h2>
        <p className="mt-2 text-sm text-muted">
          Müşteri topluluğunda da kurallarımız geçerli: üyelerden ödeme ya da bağış istenmez, taciz ve zorbalığa izin verilmez,
          kişisel veriler KVKK’ya uygun ve açık rızayla işlenir. Satış yapmak için değil, müşterine daha iyi hizmet vermek için kur.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/panel#topluluk-kur" className="rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white">
            + Topluluk Kur
          </Link>
          <Link href="/kurallar" className="rounded-xl border border-line bg-white px-5 py-3 font-semibold">
            Kurallar
          </Link>
        </div>
      </section>
    </main>
  );
}
