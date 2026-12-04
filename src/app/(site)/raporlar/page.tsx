// src/app/raporlar/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { formatNumber, formatPercent, STK_REPORT } from '@/lib/stk-report';
import { HorizontalBars, ShareBar, TrendLine } from '@/components/charts/bars';
import { InventoryExplorer } from './inventory-explorer';

export const metadata: Metadata = {
  title: 'Türkiye sivil toplum raporu 2025–2026',
  description:
    'Türkiye’de dernek, vakıf, kooperatif ve gönüllü toplulukların güncel sayıları, il dağılımı, faaliyet alanları ve tematik STK envanteri.',
};

const r = STK_REPORT;

function Section({ id, title, lead, children }: { id: string; title: string; lead?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 rounded-2xl border border-line bg-white p-5 md:p-6">
      <h2 id={`${id}-title`} className="text-lg font-semibold">
        {title}
      </h2>
      {lead ? <p className="mt-1 text-sm text-muted">{lead}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function ReportsPage() {
  const cities = r.cities.filter((c) => c.rank !== 'Son 4 İl');
  const lowest = r.cities.filter((c) => c.rank === 'Son 4 İl');
  const youth = r.activityShares.items.find((i) => i.label === 'Gençlik');
  const rights = r.activityShares.items.find((i) => i.label === 'Hak ve savunuculuk');

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <p className="text-sm font-semibold text-brand-700">Raporlar · Aralık 2026</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight md:text-4xl">Türkiye sivil toplum raporu 2025–2026</h1>
      <p className="mt-3 max-w-3xl text-lg text-muted">
        Türkiye’de {formatNumber(r.kpis[0].value)} faal dernek ve {formatNumber(r.kpis[1].value)} aktif özel hukuk vakfı
        var; ama kamu yararı statüsü derneklerin yalnızca {formatPercent(r.privilegedStatus[0].percent)}’ında. Bu sayfa
        DERBİS, VGM ve STİGM kesitlerinden derlenen envanteri topluluk kurucuları için özetler.
      </p>
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <a href="/raporlar/stk-envanteri.csv" className="rounded-xl bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700">
          Envanteri CSV indir
        </a>
        <a href="#kaynaklar" className="rounded-xl border border-line bg-white px-4 py-2 font-semibold hover:bg-canvas">
          {r.sources.length} kaynak
        </a>
      </div>

      <nav aria-label="Rapor bölümleri" className="mt-6 flex gap-2 overflow-x-auto pb-1 text-sm">
        {[
          ['ozet', 'Özet'],
          ['trend', 'Dernek trendi'],
          ['iller', 'İller'],
          ['alanlar', 'Faaliyet alanları'],
          ['statuler', 'Statüler'],
          ['firsat', 'Fırsat alanları'],
          ['envanter', 'Envanter'],
          ['topluluklar', 'Topluluklar'],
          ['yabanci', 'Yabancı STK'],
          ['kaynaklar', 'Kaynaklar'],
        ].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="shrink-0 rounded-full border border-line bg-white px-3 py-1.5 hover:bg-canvas">
            {label}
          </a>
        ))}
      </nav>

      <div className="mt-6 space-y-6">
        <section id="ozet" aria-label="Özet göstergeler" className="scroll-mt-24">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {r.kpis.map((kpi) => (
              <li key={kpi.key} className="rounded-2xl border border-line bg-white p-5">
                <p className="text-sm text-muted">{kpi.label}</p>
                <p className="mt-1 text-3xl font-bold tabular-nums">
                  {kpi.approx ? '~' : ''}
                  {formatNumber(kpi.value)}
                  {kpi.approx ? '+' : ''}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {kpi.asOf} · {kpi.source}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Section id="trend" title="Faal dernek sayısı yavaş ama düzenli artıyor" lead="Farklı tarihli DERBİS kesitleri (federasyon, konfederasyon ve şubeler dâhil).">
            <TrendLine points={r.associationTrend} />
          </Section>

          <Section
            id="iller"
            title={`İstanbul tek başına ${formatNumber(cities[0].associations)} dernekle ilk sırada`}
            lead="En çok faal derneği olan iller (2026 kesitleri)."
          >
            <HorizontalBars ariaLabel="İllere göre faal dernek sayısı" items={cities.map((c) => ({ label: c.city, value: c.associations, hint: c.note }))} />
            <p className="mt-3 text-xs text-muted">
              En az dernek olan iller: {lowest.map((c) => `${c.city} ${formatNumber(c.associations)}`).join(', ')} (7 Ocak 2026).
            </p>
          </Section>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Section
            id="alanlar"
            title="Derneklerin yarısından fazlası mesleki ve dini alanda"
            lead={`${r.activityShares.asOf} · ${r.activityShares.source}`}
          >
            <ShareBar items={r.activityShares.items} />
          </Section>

          <Section id="statuler" title="İmtiyazlı statüler çok dar bir azınlıkta" lead="Bağışçıya vergi indirimi sağlayan statüler.">
            <ul className="space-y-4">
              {r.privilegedStatus.map((s) => (
                <li key={s.label}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium">{s.label}</span>
                    <span className="tabular-nums text-muted">
                      {formatNumber(s.count)} / {formatNumber(s.of)} · {formatPercent(s.percent)}
                    </span>
                  </div>
                  <div className="mt-1 h-3 overflow-hidden rounded-full bg-canvas" aria-hidden="true">
                    <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.max(1, s.percent)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
            <h3 className="mt-6 text-sm font-semibold">Vakıf türleri ({r.foundationTypes.asOf})</h3>
            <div className="mt-2">
              <HorizontalBars ariaLabel="Vakıf türlerine göre sayı" items={r.foundationTypes.items.map((f) => ({ label: f.label, value: f.count }))} />
            </div>
            <ul className="mt-4 space-y-1 text-sm">
              {r.thresholds.map((t) => (
                <li key={t.label}>
                  <span className="font-medium">{t.label}:</span> {t.value} <span className="text-muted">({t.note})</span>
                </li>
              ))}
            </ul>
          </Section>
        </div>

        <Section
          id="firsat"
          title="Topluluk kurucuları için fırsat alanları"
          lead="Topluluk Kur yorumu: yoğun alanlarda farklılaşmak zor, az temsil edilen alanlarda topluluk kurmak daha kolay görünür olur."
        >
          <ul className="grid gap-3 md:grid-cols-3">
            <li className="rounded-xl bg-brand-50 p-4">
              <p className="text-2xl font-bold text-brand-700">{youth ? formatPercent(youth.percent) : ''}</p>
              <p className="mt-1 text-sm">
                Gençlik derneklerinin payı. Gençlik toplulukları tüzel kişilik gerektirmeden (platform/topluluk olarak)
                hızla kurulabilir.
              </p>
            </li>
            <li className="rounded-xl bg-brand-50 p-4">
              <p className="text-2xl font-bold text-brand-700">{rights ? formatPercent(rights.percent) : ''}</p>
              <p className="mt-1 text-sm">Hak ve savunuculuk derneklerinin payı. Mahalle, tüketici ve kent hakları toplulukları az.</p>
            </li>
            <li className="rounded-xl bg-brand-50 p-4">
              <p className="text-2xl font-bold text-brand-700">{formatNumber(r.foundationTypes.items[0].count)}</p>
              <p className="mt-1 text-sm">
                Yeni vakıf var ama 2026’da kuruluş eşiği 5.000.000 TL. Erken aşamada dernek, kooperatif ya da gönüllü
                topluluk daha erişilebilir.
              </p>
            </li>
          </ul>
          <p className="mt-4 text-sm">
            <Link href="/panel" className="font-semibold text-brand-700 underline">
              Topluluğunu kur
            </Link>{' '}
            ve kişilerini, etkinliklerini, linklerini tek panelden yönet.
          </p>
        </Section>

        <Section
          id="envanter"
          title={`${r.organisations.length} kuruluşluk tematik envanter`}
          lead="Ulusal ölçekte etkin, faaliyet raporu veya resmî kayıtla teyit edilen başlıca dernek, vakıf ve altyapı kuruluşları."
        >
          <InventoryExplorer organisations={r.organisations} themes={r.themes} />
        </Section>

        <Section id="topluluklar" title="Gönüllü topluluklar ve kooperatifler" lead="Tüzel kişiliği olmayan ya da kooperatif yapısındaki güncel örnekler.">
          <ul className="grid gap-3 md:grid-cols-2">
            {r.communities.map((c) => (
              <li key={c.name} className="rounded-xl border border-line p-4">
                <p className="font-semibold">{c.name}</p>
                <p className="text-sm text-muted">
                  {c.structure} · {c.focus}
                </p>
                <p className="mt-2 text-sm">{c.activity}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="yabanci"
          title={`Türkiye’de ${formatNumber(r.foreignPermits.reduce((sum, p) => sum + p.count, 0))} yabancı STK izin satırı`}
          lead="İçişleri Bakanlığı izin türlerine göre (10 Temmuz 2025)."
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">İzin türü</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Kayıt</th>
                  <th scope="col" className="py-2 font-medium">Öne çıkan kuruluşlar</th>
                </tr>
              </thead>
              <tbody>
                {r.foreignPermits.map((p) => (
                  <tr key={p.permit} className="border-b border-line align-top last:border-0">
                    <th scope="row" className="py-3 pr-4 font-semibold">{p.permit}</th>
                    <td className="py-3 pr-4 tabular-nums">{p.countNote}</td>
                    <td className="py-3 text-muted">{p.examples}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section id="kaynaklar" title="Kaynaklar" lead="Rapordaki tüm atıflar. Sayılar farklı tarihli resmî kesitlerden geldiği için kaynaklar arasında küçük farklar olabilir.">
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-brand-700">{r.sources.length} kaynağı göster</summary>
            <ol className="mt-3 list-decimal space-y-1 pl-6 text-sm">
              {r.sources.map((s) => (
                <li key={s.n}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="underline hover:text-brand-700">
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </details>
        </Section>
      </div>
    </main>
  );
}
