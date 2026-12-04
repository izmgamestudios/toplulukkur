// src/app/(site)/hakkimizda/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { ContentPage } from '@/components/content-page';

export const metadata: Metadata = {
  title: 'Hakkımızda',
  description: 'Topluluk Kur: topluluk kurmayı, kendi topluluğunu kurarak öğreten kurucular ekosistemi.',
};

const PRINCIPLES = [
  ['Öğrenirken kur', 'İçerik tüketimi değil, kendi topluluğunda yaptığın gerçek iş ölçülür ve ödüllendirilir.'],
  ['Tek kişi, tek kayıt', 'Hedef kitle, üye, müşteri, danışan ve ekip aynı kişinin farklı aşamalarıdır.'],
  ['Kurucu zinciri', 'Mezun olan kurucu mentor olur ve yeni kurucuları yetiştirir.'],
  ['Güven önce gelir', 'Linkler insan onayından geçer, kişisel veriler KVKK’ya uygun işlenir.'],
] as const;

export default function AboutPage() {
  return (
    <ContentPage
      title="Hakkımızda"
      lead="Topluluk Kur, topluluk kurmayı öğreten bir topluluktur. Her katılımcı ilk gün kendi topluluğunu açar ve öğrendiğini orada uygular."
    >
      <p>
        Birçok insan bir topluluk kurmak ister: bir meslek grubu, bir mahalle buluşması, bir öğrenme çevresi ya da
        müşterileriyle bağ kuran bir marka. Bilgi çok, ama uygulama yalnız yapılınca yarıda kalıyor. Topluluk Kur bu
        boşluğu kapatmak için var: eğitimi, aracı ve mentorluğu tek bir yerde birleştirir.
      </p>
      <p>
        <strong>Topluluk Kur kâr amacı gütmeyen bir oluşumdur.</strong> Gönüllü emekle ve açık kaynakla ilerler; dernek ve
        vakıf envanterimizi herkesin kullanabilmesi için <Link href="/acik-veri">açık veri</Link> olarak paylaşırız.
      </p>
      <h2>Girişimler için: müşterinin de bir topluluğu olsun</h2>
      <p>
        Ürün ya da hizmet satan her girişim, satıştan sonra müşterisiyle kurduğu ilişki kadar güçlüdür. Çağrı merkezi ve
        müşteri hizmetleri sorunları tek tek çözer; bir müşteri topluluğu ise müşterilerin birbirine yardım ettiği, geri
        bildirimin tek yerde toplandığı ve sadık müşterilerin elçiye dönüştüğü kalıcı bir yapı kurar.{' '}
        <Link href="/girisimler">Girişimin için topluluk kur</Link>.
      </p>

      <h2>İlkelerimiz</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {PRINCIPLES.map(([title, body]) => (
          <li key={title} className="rounded-2xl border border-line bg-white p-5">
            <p className="font-semibold">{title}</p>
            <p className="mt-1 text-sm text-muted">{body}</p>
          </li>
        ))}
      </ul>

      <h2>Nasıl çalışır?</h2>
      <ol className="list-decimal space-y-2 pl-5">
        <li>Topluluğunu aç ve katılım linkini, QR kodunu al.</li>
        <li>Kişilerini panoda hedef kitleden ekibe doğru taşı.</li>
        <li>Haftalık etkinlik ritmini kur, yoklama al.</li>
        <li>Gruplarını ve formlarını onaylı linklerle paylaş, haritada görün.</li>
        <li>Dört hafta ritmi sürdür, mezun ol, mentor ol.</li>
      </ol>

      <h2>Kim yapıyor?</h2>
      <p>
        Topluluk Kur, Sakarya merkezli yazılım şirketi IZM Game Studios tarafından geliştiriliyor. Ekibin ve katkı
        verenlerin listesi <Link href="/emegi-gecenler">Emeği geçenler</Link> sayfasında.
      </p>
    </ContentPage>
  );
}
