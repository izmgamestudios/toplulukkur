// src/app/(site)/acik-veri/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import inventory from '../../../../acik-veri/data/stk-envanteri.json';
import { ContentPage } from '@/components/content-page';
import { NONPROFIT_NOTE, OPEN_DATA_RAW, OPEN_DATA_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Açık STK verisi',
  description: 'Türkiye’deki dernek, vakıf ve gönüllü toplulukların açık envanteri. CSV ve JSON, MIT lisansı.',
};

type Row = { id: string; ad: string; tur: string; tema: string; web_sitesi: string };
const rows = inventory as Row[];
const byTheme = Object.entries(
  rows.reduce<Record<string, number>>((acc, r) => {
    acc[r.tema] = (acc[r.tema] ?? 0) + 1;
    return acc;
  }, {}),
).sort((a, b) => b[1] - a[1]);

const FILES = [
  { name: 'stk-envanteri.csv', note: `${rows.length} kayıt · 78 kuruluş + gönüllü topluluklar · MIT` },
  { name: 'stk-envanteri.json', note: 'Aynı veri, JSON' },
  { name: 'wikidata-tr-stk.csv', note: 'Wikidata’daki Türkiye merkezli dernek/vakıf/STK’lar · CC0 (otomatik güncellenir)' },
];

export default function OpenDataPage() {
  return (
    <ContentPage
      title="Açık STK verisi"
      lead="Türkiye’deki dernek, vakıf, platform ve gönüllü toplulukların açık ve makinece okunabilir listesi. Herkes kullanabilir, geliştirebilir."
    >
      <p className="rounded-2xl border border-brand-100 bg-brand-50 p-4 text-sm">
        <strong>{NONPROFIT_NOTE}</strong> Liste MIT lisansıyla açık kaynaktır; Wikidata kaynaklı dosyalar CC0 (kamu malı) verisidir.
        Listelenen kuruluşlar adına işlem yapmayız, bağış toplamayız.
      </p>

      <h2>Dosyalar</h2>
      <ul className="not-prose grid gap-3 sm:grid-cols-3">
        {FILES.map((f) => (
          <li key={f.name} className="rounded-2xl border border-line bg-white p-4">
            <a href={`${OPEN_DATA_RAW}/${f.name}`} className="font-semibold text-brand-700 underline" download>
              {f.name}
            </a>
            <p className="mt-1 text-xs text-muted">{f.note}</p>
          </li>
        ))}
      </ul>
      <p>
        Kaynak kod, alan açıklamaları ve güncelleme betikleri:{' '}
        <a href={OPEN_DATA_URL} target="_blank" rel="noopener noreferrer">
          GitHub’daki açık veri klasörü
        </a>
        . Hata ya da eksik gördüysen issue aç veya pull request gönder.
      </p>

      <h2>Temalara göre</h2>
      <ul className="not-prose space-y-1 text-sm">
        {byTheme.map(([theme, n]) => (
          <li key={theme} className="flex justify-between rounded-lg bg-white px-3 py-2">
            <span>{theme}</span>
            <span className="tabular-nums text-muted">{n}</span>
          </li>
        ))}
      </ul>

      <h2>Sitede nerede?</h2>
      <p>
        Envanterdeki her kuruluş <Link href="/linkler">Topluluğa katıl</Link> sayfasında “Resmi kurum” kaydı olarak yer alır;
        ayrıntılı analiz <Link href="/raporlar">STK raporunda</Link>. Bilgiler rapor tarihindeki kamuya açık kaynaklara dayanır;
        bir kuruluşla ilişki kurmadan önce DERBİS, Vakıflar Genel Müdürlüğü ve kuruluşun resmi kanallarından doğrula.
      </p>
    </ContentPage>
  );
}
