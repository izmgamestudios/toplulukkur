// scripts/build.mjs
// Builds data/stk-envanteri.{json,csv} from the Topluluk Kur 2026 civil-society report (78 organisations
// + volunteer communities). Deterministic and offline; run: node scripts/build.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { csvCell as esc, slugify } from './lib.mjs';

const report = JSON.parse(readFileSync(new URL('./source-report.json', import.meta.url), 'utf8'));
const enrichPath = new URL('../data/wikidata-eslesmeler.json', import.meta.url);
const enrich = existsSync(enrichPath) ? JSON.parse(readFileSync(enrichPath, 'utf8')) : {};

const themeTitle = Object.fromEntries(report.themes.map((t) => [t.code, t.title]));
const legalKind = (legal) => {
  const l = legal.toLocaleLowerCase('tr-TR');
  if (l.startsWith('vakıf')) return 'vakif';
  if (l.startsWith('dernek')) return 'dernek';
  if (l.includes('federasyon')) return 'federasyon';
  if (l.includes('kooperatif')) return 'kooperatif';
  if (l.includes('platform') || l.includes('ağ') || l.includes('girişim')) return 'platform';
  return 'diger';
};

const rows = [];
for (const o of report.organisations) {
  const id = slugify(o.name);
  rows.push({
    id,
    ad: o.name,
    tur: legalKind(o.legalType),
    hukuki_yapi: o.legalType,
    statu: o.status ?? '',
    tema_kodu: o.theme,
    tema: themeTitle[o.theme] ?? '',
    ozet: o.activity,
    ...pickEnrich(id),
  });
}
for (const c of report.communities) {
  const id = slugify(c.name);
  rows.push({
    id,
    ad: c.name,
    tur: 'topluluk',
    hukuki_yapi: c.structure,
    statu: '',
    tema_kodu: '4.1',
    tema: 'Teknoloji, İklim, Kent, Gıda ve Doğrulama Toplulukları',
    ozet: `${c.focus}. ${c.activity}`,
    ...pickEnrich(id),
  });
}

function pickEnrich(id) {
  const e = enrich[id] ?? {};
  return { web_sitesi: e.website ?? '', sehir: e.city ?? '', wikidata: e.qid ?? '' };
}

const seen = new Set();
for (const r of rows) {
  if (seen.has(r.id)) throw new Error(`duplicate id ${r.id}`);
  seen.add(r.id);
}

const COLS = ['id', 'ad', 'tur', 'hukuki_yapi', 'statu', 'tema_kodu', 'tema', 'sehir', 'web_sitesi', 'wikidata', 'ozet'];
writeFileSync(new URL('../data/stk-envanteri.json', import.meta.url), JSON.stringify(rows, null, 2) + '\n');
writeFileSync(
  new URL('../data/stk-envanteri.csv', import.meta.url),
  '﻿' + [COLS.join(','), ...rows.map((r) => COLS.map((c) => esc(r[c])).join(','))].join('\n') + '\n',
);
console.log(`stk-envanteri: ${rows.length} kayıt (${rows.filter((r) => r.web_sitesi).length} web sitesi)`);
