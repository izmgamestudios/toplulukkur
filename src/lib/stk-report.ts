// src/lib/stk-report.ts
import report from '@/data/stk-report.json';

export type StkOrganisation = {
  theme: string;
  name: string;
  legalType: string;
  status: string;
  activity: string;
};

export type StkCommunity = { name: string; structure: string; focus: string; activity: string };

export type StkReport = {
  title: string;
  kpis: { key: string; label: string; value: number; approx?: boolean; asOf: string; source: string }[];
  associationTrend: { date: string; label: string; value: number; source: string }[];
  activityShares: { asOf: string; source: string; items: { label: string; percent: number }[] };
  privilegedStatus: { label: string; count: number; of: number; percent: number; asOf: string }[];
  foundationTypes: { asOf: string; source: string; items: { label: string; count: number }[] };
  thresholds: { label: string; value: string; note: string }[];
  cities: { rank: string; city: string; associations: number; asOf: string; note: string }[];
  themes: { code: string; title: string }[];
  organisations: StkOrganisation[];
  communities: StkCommunity[];
  foreignPermits: { permit: string; count: number; countNote: string; examples: string }[];
  sources: { n: number; title: string; url: string }[];
};

/** Data imported by scripts/import-stk-report.py from data/stk-raporu-2026-12.md. */
export const STK_REPORT = report as StkReport;

export const formatNumber = (value: number) => new Intl.NumberFormat('tr-TR').format(value);
export const formatPercent = (value: number) =>
  `%${new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)}`;

/** RFC 4180 CSV; fields are always quoted so commas, quotes and newlines are safe. */
export function toCsv(rows: Record<string, string | number>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const quote = (value: string | number) => {
    const text = String(value);
    // Neutralise spreadsheet formula injection (=, +, -, @ at the start of a cell).
    const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  return [headers.map(quote).join(','), ...rows.map((row) => headers.map((h) => quote(row[h] ?? '')).join(','))].join('\r\n');
}
