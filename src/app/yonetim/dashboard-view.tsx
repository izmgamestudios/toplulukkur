// src/app/yonetim/dashboard-view.tsx
import Link from 'next/link';
import { HorizontalBars } from '@/components/charts/bars';
import { STAGE_LABELS, STAGES } from '@/lib/domain';
import { formatNumber } from '@/lib/stk-report';
import type { AdminOverview } from './admin-context';
import { PageHeader } from '@/components/dashboard/shell';

const weekLabel = (iso: string) =>
  new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));

/** Pure view of the admin overview (no data fetching), so it can be rendered with sample data too. */
export function DashboardView({ o, email }: { o: AdminOverview; email: string | null }) {
  const user = { email };
  const weekly = o.weekly ?? [];
  const maxWeekly = Math.max(1, ...weekly.map((w) => w.contacts));
  const consentRate = o.contacts_total ? Math.round((o.contacts_with_consent / o.contacts_total) * 100) : 0;

  const kpis: { label: string; value: string; hint: string; href?: string; alert?: boolean }[] = [
    { label: 'Topluluk', value: formatNumber(o.communities_total), hint: `${formatNumber(o.communities_public)} herkese açık`, href: '/yonetim/topluluklar' },
    { label: 'Kurucu', value: formatNumber(o.founders), hint: `${formatNumber(o.member_accounts)} ekip/üye hesabı` },
    { label: 'Kişi (tüm topluluklar)', value: formatNumber(o.contacts_total), hint: `Son 7 gün +${formatNumber(o.contacts_7d)} · KVKK onayı %${consentRate}` },
    { label: 'Etkinlik', value: formatNumber(o.events_total), hint: `Son 30 gün ${formatNumber(o.events_30d)} · ${formatNumber(o.attendance_total)} yoklama` },
    {
      label: 'Onay bekleyen link',
      value: formatNumber(o.links_pending),
      hint: `${formatNumber(o.links_approved)} yayında · ${formatNumber(o.links_rejected)} reddedildi`,
      href: '/yonetim/linkler',
      alert: o.links_pending > 0,
    },
    { label: 'Link tıklaması (30 gün)', value: formatNumber(o.clicks_30d), hint: `Toplam dağıtılan XP ${formatNumber(o.xp_total)}` },
  ];

  return (
    <>
      <PageHeader title="Genel bakış" subtitle={`Platform admini: ${user.email ?? ''}`} />

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((k) => {
          const body = (
            <>
              <p className="text-sm text-muted">{k.label}</p>
              <p className={`mt-1 text-3xl font-bold tabular-nums ${k.alert ? 'text-amber-700' : ''}`}>{k.value}</p>
              <p className="mt-1 text-xs text-muted">{k.hint}</p>
            </>
          );
          return (
            <li key={k.label}>
              {k.href ? (
                <Link
                  href={k.href}
                  className={`block h-full rounded-2xl border bg-white p-5 hover:border-brand-500 ${k.alert ? 'border-amber-300' : 'border-line'}`}
                >
                  {body}
                </Link>
              ) : (
                <div className="h-full rounded-2xl border border-line bg-white p-5">{body}</div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <section aria-labelledby="weekly-title" className="rounded-2xl border border-line bg-white p-5">
          <h2 id="weekly-title" className="font-semibold">
            Son 8 hafta: yeni topluluk ve kişi
          </h2>
          <p className="mt-1 text-xs text-muted">Çubuk: yeni kişi · altta: yeni topluluk</p>
          <ol className="mt-4 grid grid-cols-8 items-end gap-2" aria-label="Haftalık yeni topluluk ve kişi sayısı">
            {weekly.map((w) => (
              <li key={w.week} className="flex flex-col items-center gap-1">
                <span aria-hidden="true" className="text-[11px] font-semibold tabular-nums">{w.contacts}</span>
                <div className="flex h-32 w-full items-end justify-center" aria-hidden="true">
                  <span className="w-3/4 rounded-t bg-brand-500" style={{ height: `${Math.max(2, (w.contacts / maxWeekly) * 100)}%` }} />
                </div>
                <span className="text-[11px] tabular-nums text-muted">{weekLabel(w.week)}</span>
                <span className="sr-only">
                  {weekLabel(w.week)} haftası: {w.communities} topluluk, {w.contacts} kişi
                </span>
                <span aria-hidden="true" className="rounded bg-canvas px-1.5 text-[11px] tabular-nums">
                  +{w.communities}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="funnel-title" className="rounded-2xl border border-line bg-white p-5">
          <h2 id="funnel-title" className="font-semibold">
            Platform geneli yaşam döngüsü
          </h2>
          <p className="mb-4 mt-1 text-sm text-muted">Tüm toplulukların kişileri aşamalara göre.</p>
          <HorizontalBars
            ariaLabel="Aşamalara göre kişi sayısı"
            items={STAGES.map((stage) => ({ label: STAGE_LABELS[stage], value: o.contacts_by_stage[stage] ?? 0 }))}
          />
        </section>
      </div>

      <section aria-labelledby="actions-title" className="mt-6 rounded-2xl border border-line bg-white p-5">
        <h2 id="actions-title" className="font-semibold">
          Hızlı işlemler
        </h2>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <Link href="/yonetim/linkler" className="rounded-xl bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700">
            Link onaylarına git{o.links_pending ? ` (${o.links_pending})` : ''}
          </Link>
          <Link href="/yonetim/topluluklar" className="rounded-xl border border-line px-4 py-2 font-semibold hover:bg-canvas">
            Toplulukları yönet
          </Link>
          <Link href="/raporlar" className="rounded-xl border border-line px-4 py-2 font-semibold hover:bg-canvas">
            Sivil toplum raporu
          </Link>
          <Link href="/harita" className="rounded-xl border border-line px-4 py-2 font-semibold hover:bg-canvas">
            Haritayı aç
          </Link>
        </div>
      </section>
    </>
  );
}
