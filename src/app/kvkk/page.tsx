// src/app/kvkk/page.tsx
import type { Metadata } from 'next';
import { ContentPage } from '@/components/content-page';
import { CONTACT_EMAIL } from '@/lib/site';

export const metadata: Metadata = { title: 'KVKK aydınlatma metni' };

// TASLAK: yayından önce hukuk danışmanı / KVKK Uyum Kiti şablonuyla gözden geçirilmeli.
export default function KvkkPage() {
  return (
    <ContentPage
      title="KVKK aydınlatma metni"
      lead="6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında, Topluluk Kur üzerinden işlenen kişisel veriler hakkında bilgilendirme."
    >
      <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
        Bu metin taslaktır ve yayın öncesinde hukuki olarak gözden geçirilecektir.
      </p>

      <h2>Veri sorumlusu</h2>
      <p>
        Katılım formları yoluyla toplanan kişisel veriler bakımından veri sorumlusu, ilgili topluluğun kurucusudur.
        Topluluk Kur (IZM Game Studios) platformu sağlayan veri işleyen sıfatıyla hareket eder. Kurucu hesapları için
        veri sorumlusu Topluluk Kur’dur.
      </p>

      <h2>İşlenen veriler</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>Kimlik ve iletişim: ad soyad, e-posta, isteğe bağlı telefon</li>
        <li>Topluluk ilişkisi: aşama, etiketler, etkinlik katılımı, kayıt kaynağı (ör. QR)</li>
        <li>Hesap: giriş için e-posta adresi; oturum çerezleri</li>
        <li>Link tıklamaları: kişisel veri içermeyen günlük toplam sayılar</li>
      </ul>

      <h2>Amaç ve hukuki sebep</h2>
      <p>
        Veriler topluluk iletişimi, etkinlik organizasyonu ve topluluk faaliyetlerinin yürütülmesi amacıyla, katılım
        formunda verilen açık rıza ve hesap için sözleşmenin ifası hukuki sebeplerine dayanılarak işlenir.
      </p>

      <h2>Aktarım ve saklama</h2>
      <p>
        Veriler yalnızca ilgili topluluğun yetkili yöneticileri tarafından görülebilir ve topluluklar arasında
        paylaşılmaz. Barındırma hizmet sağlayıcılarının sunucu konumları ve saklama süreleri yayın öncesinde bu
        metne eklenecektir.
      </p>

      <h2>Haklarınız</h2>
      <p>
        KVKK’nın 11. maddesi kapsamında verilerinize erişme, düzeltme, silme ve itiraz etme haklarınızı kullanmak
        için <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> adresine yazabilirsiniz.
      </p>
    </ContentPage>
  );
}
