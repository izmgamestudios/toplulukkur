// src/lib/safety.ts
import type { ReportCategory, ReportStatus } from './database.types';

export const REPORT_CATEGORIES: { value: ReportCategory; label: string }[] = [
  { value: 'para_bagis', label: 'Para / bağış isteme' },
  { value: 'taciz', label: 'Taciz' },
  { value: 'irkcilik_nefret', label: 'Irkçılık / nefret söylemi' },
  { value: 'zorbalik', label: 'Zorbalık' },
  { value: 'dolandiricilik', label: 'Dolandırıcılık' },
  { value: 'cocuk_guvenligi', label: 'Çocuk güvenliği' },
  { value: 'sahte_hesap', label: 'Sahte hesap / taklit' },
  { value: 'spam', label: 'Spam' },
  { value: 'diger', label: 'Diğer' },
];

export const REPORT_CATEGORY_LABEL = Object.fromEntries(REPORT_CATEGORIES.map((c) => [c.value, c.label])) as Record<ReportCategory, string>;

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  open: 'Açık',
  reviewing: 'İnceleniyor',
  resolved: 'Çözüldü',
  rejected: 'Reddedildi',
};

/** Official channels. Kept as data so /kurallar, /sikayet and the footer stay in sync. */
export const HELP_RESOURCES: { name: string; contact: string; href: string; note: string }[] = [
  { name: 'Acil Çağrı', contact: '112', href: 'tel:112', note: 'Can güvenliği tehlikedeyse önce burayı ara. Polis, jandarma, ambulans ve itfaiye tek numarada.' },
  { name: 'ALO 183', contact: '183', href: 'tel:183', note: 'Aile, kadın, çocuk ve sosyal hizmet danışma hattı; 7/24 ve ücretsiz.' },
  { name: 'İhbar Web', contact: 'ihbarweb.org.tr · 166', href: 'https://www.ihbarweb.org.tr', note: 'İnternetteki yasa dışı içerikleri bildirme hattı.' },
  { name: 'Güvenli İnternet Hattı', contact: '141', href: 'tel:141', note: 'İnternette karşılaşılan zararlı içerik ve siber zorbalık için danışma.' },
  { name: 'CİMER', contact: 'cimer.gov.tr', href: 'https://www.cimer.gov.tr', note: 'Kamu kurumlarına başvuru, şikayet ve ihbar.' },
  { name: 'Türkiye İnsan Hakları ve Eşitlik Kurumu', contact: 'tihek.gov.tr', href: 'https://www.tihek.gov.tr', note: 'Ayrımcılık ve insan hakları ihlali başvuruları.' },
  { name: 'Cumhuriyet Başsavcılığı', contact: 'e-Devlet · adliye', href: 'https://www.turkiye.gov.tr', note: 'Suç duyurusu; bulunduğun ildeki adliyeye ya da e-Devlet üzerinden.' },
  { name: 'Emniyet / Jandarma', contact: '112 · en yakın karakol', href: 'tel:112', note: 'Şikayet ve ifade için en yakın karakola başvurabilirsin.' },
];

export const PLATFORM_DISCLAIMER =
  'Topluluk Kur bir aracı platformdur. Topluluklar bağımsız kişilerce kurulur ve yönetilir; yeni kurulan toplulukların faaliyetlerinden, etkinliklerinden ve paylaşımlarından ilgili kurucular sorumludur.';

/** Tier-proportional waiver template a founder can start from and edit. */
export function waiverTemplate(tier: number | null, communityName: string): string {
  const size = tier ?? 16;
  const scale =
    size <= 8
      ? 'küçük ve birbirini tanıyan bir grup'
      : size <= 64
        ? 'düzenli buluşan orta ölçekli bir topluluk'
        : size <= 256
          ? 'birden fazla ekip ve gönüllüyle yürüyen geniş bir topluluk'
          : 'yüzlerce katılımcısı olan büyük bir topluluk';
  const extra =
    size >= 64
      ? '\n\n5. Etkinliklerde fotoğraf ve video çekilebilir; görüntülenmek istemiyorsan organizatöre söyle.\n6. Büyük etkinliklerde organizatörün güvenlik ve tahliye talimatlarına uyarım.'
      : '';
  return `${communityName} gönüllü bir topluluktur (${size} kişiye kadar, ${scale}).

1. Etkinliklere kendi isteğimle ve kendi sorumluluğumda katılıyorum.
2. Topluluk benden para, bağış veya ücret istemez; isteyen olursa bildireceğim.
3. Taciz, ırkçılık, nefret söylemi ve zorbalığa katılmayacağım; görürsem bildireceğim.
4. Kişisel eşyalarım ve sağlığımla ilgili sorumluluk bana aittir.${extra}

Topluluk Kur yalnızca aracı platformdur; topluluğun faaliyetlerinden topluluk kurucusu sorumludur.`;
}

export function consentTemplate(communityName: string): string {
  return `${communityName} topluluğuna katılırken verdiğim ad, e-posta ve telefon bilgilerimin yalnızca topluluk duyuruları ve etkinlik iletişimi için kurucu ekip tarafından işlenmesine açık rıza veriyorum. Bilgilerim üçüncü kişilere satılmaz veya devredilmez. Rızamı istediğim zaman geri çekebilir, verilerimin silinmesini isteyebilirim.`;
}
