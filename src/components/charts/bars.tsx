// src/components/charts/bars.tsx
import { formatNumber, formatPercent } from '@/lib/stk-report';

/** Horizontal bars, scaled to the largest value. Pure server-rendered HTML (no chart library). */
export function HorizontalBars({
  items,
  valueLabel = formatNumber,
  ariaLabel,
}: {
  items: { label: string; value: number; hint?: string }[];
  valueLabel?: (value: number) => string;
  ariaLabel: string;
}) {
  const max = Math.max(...items.map((i) => i.value));
  return (
    <ul className="space-y-2" aria-label={ariaLabel}>
      {items.map((item) => (
        <li key={item.label} className="grid grid-cols-[110px_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[150px_1fr_auto]">
          <span className="truncate font-medium" title={item.hint ?? item.label}>
            {item.label}
          </span>
          <span className="h-3 overflow-hidden rounded-full bg-canvas" aria-hidden="true">
            <span className="block h-full rounded-full bg-brand-500" style={{ width: `${Math.max(1, (item.value / max) * 100)}%` }} />
          </span>
          <span className="tabular-nums text-muted">{valueLabel(item.value)}</span>
        </li>
      ))}
    </ul>
  );
}

/** One 100% bar split into parts, with a legend list (colours are decorative; values are in the text). */
export function ShareBar({ items }: { items: { label: string; percent: number }[] }) {
  const colors = ['bg-brand-600', 'bg-brand-500', 'bg-amber-400', 'bg-emerald-500', 'bg-sky-500', 'bg-line'];
  return (
    <div>
      <div className="flex h-5 overflow-hidden rounded-full" aria-hidden="true">
        {items.map((item, index) => (
          <span key={item.label} className={colors[index % colors.length]} style={{ width: `${item.percent}%` }} />
        ))}
      </div>
      <ul className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
        {items.map((item, index) => (
          <li key={item.label} className="flex items-center gap-2">
            <span aria-hidden="true" className={`size-3 rounded-sm ${colors[index % colors.length]}`} />
            <span className="flex-1">{item.label}</span>
            <span className="tabular-nums text-muted">{formatPercent(item.percent)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Line chart of a slowly growing count. The y-axis does NOT start at zero (it would hide a ~2.5% change);
 * the chart says so in its caption.
 */
export function TrendLine({ points }: { points: { label: string; value: number }[] }) {
  const width = 640;
  const height = 220;
  const pad = { top: 28, right: 48, bottom: 36, left: 48 };
  const values = points.map((p) => p.value);
  const min = Math.floor(Math.min(...values) / 1000) * 1000;
  const max = Math.ceil(Math.max(...values) / 1000) * 1000;
  const x = (i: number) => pad.left + (i * (width - pad.left - pad.right)) / (points.length - 1);
  const y = (v: number) => pad.top + ((max - v) * (height - pad.top - pad.bottom)) / (max - min);
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(p.value)}`).join(' ');

  return (
    <figure>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Faal dernek sayısı ${points[0].label} ${formatNumber(points[0].value)} iken ${points.at(-1)?.label} ${formatNumber(points.at(-1)?.value ?? 0)} oldu`}
        className="h-auto w-full"
      >
        <line x1={pad.left} x2={width - pad.right} y1={height - pad.bottom} y2={height - pad.bottom} stroke="#e7e5e4" />
        <path d={path} fill="none" stroke="#d9480f" strokeWidth={2.5} />
        {points.map((p, i) => (
          <g key={p.label}>
            <circle cx={x(i)} cy={y(p.value)} r={4.5} fill="#d9480f" />
            <text x={x(i)} y={y(p.value) - 10} textAnchor="middle" fontSize={12} fontWeight={600} fill="#1c1917">
              {formatNumber(p.value)}
            </text>
            <text x={x(i)} y={height - 12} textAnchor="middle" fontSize={12} fill="#57534e">
              {p.label}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-1 text-xs text-muted">
        Dikey eksen {formatNumber(min)}’den başlar; artış toplamda %
        {(((values.at(-1)! - values[0]) / values[0]) * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}’dir.
      </figcaption>
    </figure>
  );
}
