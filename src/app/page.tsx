// src/app/page.tsx
import Link from 'next/link';
import { LEVELS, STAGE_LABELS, STAGES } from '@/lib/domain';

const PRINCIPLES = [
  {
    title: 'Öğrenirken kur',
    body: 'İçerik izlemek puan kazandırmaz. Kendi topluluğunda yaptığın her gerçek adım ölçülür ve ödüllendirilir.',
  },
  {
    title: 'Tek panel, tek kişi kaydı',
    body: 'Hedef kitle, üye, müşteri, danışan ve ekip aynı kişinin farklı aşamaları. Beş ayrı araç yerine tek bir yaşam döngüsü.',
  },
  {
    title: 'Kurucu zinciri',
    body: 'Mezun olan kurucu mentor olur, yeni kurucuları yetiştirir. Her halka ekosistemi büyütür.',
  },
];

const FEATURES = [
  { title: 'Kişi panosu', body: 'Hedef kitle, takipçi, üye, aktif üye, müşteri, danışan ve ekip: 7 aşamalı tek pano.', href: '/panel' },
  { title: 'Etkinlik ve haftalık seri', body: 'Etkinlik ekle, yoklama al; her hafta bir etkinlik serini büyütür.', href: '/panel' },
  { title: 'Onaylı linkler', body: 'Telegram, WhatsApp, Slack, Facebook, Skool, YouTube, web, e-posta ve başvuru formu.', href: '/linkler' },
  { title: 'QR ile katılım', body: 'Afişe, sunuma, masaya koy; QR’dan gelenler ayrıca etiketlenir.', href: '/panel' },
  { title: 'Topluluk haritası', body: 'Yerel buluşma noktaları OpenStreetMap üzerinde.', href: '/harita' },
  { title: 'XP ve seviyeler', body: 'Gerçek topluluk işi XP kazandırır; içerik izlemek değil.', href: '/#seviyeler' },
];

const JOURNEY = [
  { step: 'Kıvılcım', task: 'Topluluğunu aç, hedef kitleni tanımla.' },
  { step: 'Çekirdek', task: 'İlk 10 kişiyi ekle, 3’ünü üyeye çevir.' },
  { step: 'Ritim', task: 'Haftalık ritüelini başlat, ilk etkinliğini yap.' },
  { step: 'Değer', task: 'İlk müşterini ya da danışanını kazan.' },
  { step: 'Ekip', task: 'İlk moderatörünü ya da ambassador’ını ata.' },
  { step: 'Mentor', task: 'Yeni kohorttan 2–3 kurucuya akran mentorluğu yap.' },
];

export default function HomePage() {
  return (
    <main>
      <section className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-[1.2fr_1fr] md:py-24">
          <div>
            <p className="mb-3 inline-block rounded-full bg-brand-50 px-3 py-1 text-sm font-medium text-brand-700">
              Topluluk kurmayı öğreten topluluk
            </p>
            <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-5xl">
              Topluluk kurmayı, kendi topluluğunu kurarak öğren.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">
              Topluluk Kur’a katıldığın gün kendi topluluğunu açarsın. Hedef kitleni, üyelerini,
              müşterilerini, danışanlarını ve ekibini tek panelden yönetir; her adımda seviye
              atlarsın.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/giris?next=/panel"
                className="rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white hover:bg-brand-700"
              >
                Topluluğunu ücretsiz kur
              </Link>
              <a
                href="#yolculuk"
                className="rounded-xl border border-line bg-white px-5 py-3 font-semibold hover:bg-canvas"
              >
                Kurucu yolculuğunu gör
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-canvas p-5" aria-label="Yaşam döngüsü">
            <p className="mb-3 text-sm font-semibold text-muted">Bir kişinin yolculuğu</p>
            <ol className="space-y-2">
              {STAGES.map((stage, index) => (
                <li
                  key={stage}
                  className="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-2.5"
                >
                  <span className="grid size-7 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                    {index + 1}
                  </span>
                  <span className="font-medium">{STAGE_LABELS[stage]}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-bold tracking-tight">Üç ilke</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {PRINCIPLES.map((item) => (
            <article key={item.title} className="rounded-2xl border border-line bg-white p-6">
              <h3 className="font-semibold">{item.title}</h3>
              <p className="mt-2 text-muted">{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="ozellikler" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-16">
        <h2 className="text-2xl font-bold tracking-tight">Platformda neler var?</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((item) => (
            <li key={item.title}>
              <Link href={item.href} className="block h-full rounded-2xl border border-line bg-white p-5 hover:border-brand-500">
                <h3 className="font-semibold">{item.title}</h3>
                <p className="mt-1 text-sm text-muted">{item.body}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="yolculuk" className="scroll-mt-20 border-y border-line bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-bold tracking-tight">Kurucu Kampı: 8 haftada yaşayan bir topluluk</h2>
          <p className="mt-2 max-w-2xl text-muted">
            Mezuniyet ölçütü içerik bitirmek değil: en az 10 aktif üyeli topluluğunun 4 hafta boyunca
            haftalık ritmini sürdürmesi.
          </p>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {JOURNEY.map((item, index) => (
              <li key={item.step} className="rounded-2xl border border-line p-5">
                <span className="text-sm font-semibold text-brand-700">{index + 1}. adım</span>
                <h3 className="mt-1 text-lg font-semibold">{item.step}</h3>
                <p className="mt-1 text-muted">{item.task}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="seviyeler" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16">
        <h2 className="text-2xl font-bold tracking-tight">Seviyeler</h2>
        <p className="mt-2 max-w-2xl text-muted">
          XP yalnızca topluluğunda ürettiğin sonuçlardan gelir: kişi eklemek, kişileri bir sonraki
          aşamaya taşımak, etkinlik yapmak.
        </p>
        <ul className="mt-6 flex flex-wrap gap-3">
          {LEVELS.map((level) => (
            <li key={level.name} className="rounded-xl border border-line bg-white px-4 py-3">
              <span className="font-semibold">{level.name}</span>
              <span className="ml-2 text-sm text-muted">{level.min} XP</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
