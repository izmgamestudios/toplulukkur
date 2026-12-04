// src/app/raporlar/stk-envanteri.csv/route.ts
import { STK_REPORT, toCsv } from '@/lib/stk-report';

/** Downloadable inventory (organisations + communities) as UTF-8 CSV with BOM for Excel. */
export function GET() {
  const themeTitle = new Map(STK_REPORT.themes.map((t) => [t.code, t.title]));
  const rows = [
    ...STK_REPORT.organisations.map((o) => ({
      kategori: 'Kuruluş',
      tema: `${o.theme} ${themeTitle.get(o.theme) ?? ''}`.trim(),
      ad: o.name,
      hukuki_tur: o.legalType,
      statu_ya_da_odak: o.status,
      faaliyet: o.activity,
    })),
    ...STK_REPORT.communities.map((c) => ({
      kategori: 'Topluluk / Kooperatif',
      tema: '4.1 Teknoloji, İklim, Kent, Gıda ve Doğrulama Toplulukları',
      ad: c.name,
      hukuki_tur: c.structure,
      statu_ya_da_odak: c.focus,
      faaliyet: c.activity,
    })),
  ];

  return new Response(`﻿${toCsv(rows)}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="toplulukkur-stk-envanteri-2026-12.csv"',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
