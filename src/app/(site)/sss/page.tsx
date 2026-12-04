// src/app/sss/page.tsx
import type { Metadata } from 'next';
import { ContentPage } from '@/components/content-page';

export const metadata: Metadata = {
  title: 'Sık sorulan sorular',
  description: 'Topluluk Kur hakkında sık sorulan sorular: ücretler, link onayı, QR, harita, KVKK.',
};

const FAQ: { id: string; q: string; a: string }[] = [
  {
    id: 'nedir',
    q: 'Topluluk Kur nedir?',
    a: 'Topluluk kurmayı, kendi topluluğunu kurarak öğrendiğin bir ekosistem. Katıldığın gün kendi topluluğunu açar; kişilerini, etkinliklerini ve linklerini tek panelden yönetirsin.',
  },
  {
    id: 'ucret',
    q: 'Ücretli mi?',
    a: 'Başlangıç ücretsiz: 1 topluluk açabilirsin. Birden fazla topluluk, ekip rolleri ve gelişmiş raporlar için ücretli planlar pilot döneminden sonra açılacak.',
  },
  {
    id: 'linkler',
    q: 'Linklerim neden onay bekliyor?',
    a: 'Ziyaretçileri sahte veya zararlı adreslere yönlendirmemek için her link Topluluk Kur ekibinin onayından geçer. Onaylanmış bir linki değiştirirsen yeniden onaya düşer. Linkler yalnızca ilgili platformun resmi alan adlarıyla kabul edilir (ör. Telegram için t.me).',
  },
  {
    id: 'platformlar',
    q: 'Hangi platformların linkini ekleyebilirim?',
    a: 'Web sitesi, e-posta, telefon, başvuru formu; Telegram, WhatsApp (grup, kanal, wa.me), Discord, Slack, Skool; Instagram, X, LinkedIn, Facebook, YouTube ve TikTok. Her link yerel (şehir), ulusal (ülke) veya uluslararası olarak işaretlenir.',
  },
  {
    id: 'qr',
    q: 'QR kod nasıl çalışır?',
    a: 'Panelindeki “Paylaş & QR” sekmesinden katılım sayfanın QR kodunu PNG veya SVG olarak indirirsin. QR’ı okutup başvuranlar kişi panonda “qr” etiketiyle görünür; hangi kanalın işe yaradığını ölçebilirsin.',
  },
  {
    id: 'harita',
    q: 'Topluluğum haritada nasıl görünür?',
    a: 'Yerel bir link eklerken haritaya tıklayıp buluşma yerini işaretle. Link onaylanınca Topluluk haritasında görünür. Harita OpenStreetMap verilerini kullanır.',
  },
  {
    id: 'xp',
    q: 'XP nasıl kazanılır?',
    a: 'Topluluk açmak (+50), kişi eklemek (+5), kişiyi bir sonraki aşamaya taşımak (+10), etkinlik yapmak (+20), yoklama (+2/kişi) ve onaylanan link (+15). Her eylemin günlük bir üst sınırı vardır; puan kasmak işe yaramaz.',
  },
  {
    id: 'kvkk',
    q: 'Kişisel veriler nasıl korunuyor?',
    a: 'Kişi bilgilerini yalnızca topluluğun kurucusu, yöneticileri ve moderatörleri görebilir; topluluklar veritabanı düzeyinde birbirinden ayrıdır. Katılım formu açık rıza olmadan gönderilemez. Ayrıntılar KVKK aydınlatma metninde.',
  },
];

export default function FaqPage() {
  return (
    <ContentPage title="Sık sorulan sorular" lead="Aradığını bulamazsan İletişim sayfasından bize yaz.">
      <div className="space-y-3">
        {FAQ.map((item) => (
          <details key={item.id} id={item.id} className="group scroll-mt-24 rounded-2xl border border-line bg-white p-5">
            <summary className="cursor-pointer list-none font-semibold">
              <span className="flex items-center justify-between gap-4">
                {item.q}
                <span aria-hidden="true" className="text-brand-700 transition group-open:rotate-45">
                  +
                </span>
              </span>
            </summary>
            <p className="mt-3 text-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </ContentPage>
  );
}
