// src/lib/faq.ts
// Shared by /sss and the help chat widget.

export type FaqItem = { id: string; q: string; a: string; keywords?: string[] };

export const FAQ: FaqItem[] = [
  {
    id: 'kar-amaci',
    q: 'Topluluk Kur bir şirket mi?',
    a: 'Hayır. Topluluk Kur kâr amacı gütmeyen bir oluşumdur. Aracı bir platformuz: toplulukların faaliyetlerinden kurucuları sorumludur; biz sizden ya da topluluklar adına para veya bağış istemeyiz.',
    keywords: ['kar', 'kâr', 'şirket', 'para', 'bağış', 'ücret', 'ticari'],
  },
  {
    id: 'girisimler',
    q: 'Ürün veya hizmet satıyorum, Topluluk Kur bana ne katar?',
    a: 'Satış sonrası destek, müşteri hizmetleri ve çağrı merkezi yükünü bir müşteri topluluğuyla hafifletebilirsin: müşterilerin birbirine yardım eder, geri bildirim tek yerde toplanır, sadık müşteriler elçine dönüşür. Kendi girişiminin topluluğunu ücretsiz kurup kişi panosunda hedef kitleden müşteri ve danışana kadar herkesi yönetebilirsin.',
    keywords: ['girişim', 'şirket', 'müşteri', 'satış', 'çağrı merkezi', 'call center', 'destek', 'hizmet', 'ürün', 'marka'],
  },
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
