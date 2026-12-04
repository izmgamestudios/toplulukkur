// scripts/wikidata.mjs
// Enriches the inventory from Wikidata (CC0) and exports a wider open list of Türkiye-based
// associations, foundations and NGOs. Runs in GitHub Actions (network required):
//   node scripts/wikidata.mjs && node scripts/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { csvCell as esc, slugify } from './lib.mjs';

const UA = 'acik-stk-envanteri/1.0 (https://github.com/izmgamestudios/acik-stk-envanteri)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function sparql(query, { attempts = 3, timeoutMs = 70_000 } = {}) {
  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json' },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) return (await res.json()).results.bindings;
      console.warn(`SPARQL ${res.status}, deneme ${attempt + 1}`);
    } catch (err) {
      console.warn(`SPARQL hata: ${err.name}, deneme ${attempt + 1}`);
    }
    await sleep(3000 * (attempt + 1));
  }
  return null;
}

async function search(name) {
  const url = `https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=tr&uselang=tr&limit=5&search=${encodeURIComponent(name)}`;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) return [];
    return (await res.json()).search?.map((s) => s.id) ?? [];
  } catch {
    return [];
  }
}

const v = (b, k) => b[k]?.value ?? '';

// 1) Match our inventory names to Wikidata items located in Türkiye (Q43), with website + city.
const report = JSON.parse(readFileSync(new URL('./source-report.json', import.meta.url), 'utf8'));
const names = [...report.organisations.map((o) => o.name), ...report.communities.map((c) => c.name)];
const matches = {};
for (const name of names) {
  const clean = name.replace(/\(.*?\)/g, '').split('&')[0].trim();
  const ids = await search(clean);
  await sleep(250);
  if (ids.length === 0) continue;
  const rows = await sparql(`
    SELECT ?item ?website ?cityLabel WHERE {
      VALUES ?item { ${ids.map((id) => `wd:${id}`).join(' ')} }
      ?item wdt:P17 wd:Q43 .
      OPTIONAL { ?item wdt:P856 ?website . }
      OPTIONAL { ?item wdt:P159 ?city . }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en". }
    }`, { attempts: 2, timeoutMs: 30_000 });
  if (!rows) continue;
  const hit = ids.map((id) => rows.find((r) => v(r, 'item').endsWith(`/${id}`))).find(Boolean);
  if (hit) {
    matches[slugify(name)] = {
      qid: v(hit, 'item').split('/').pop(),
      website: v(hit, 'website'),
      city: v(hit, 'cityLabel').replace(/^Q\d+$/, ''),
    };
  }
  await sleep(250);
}
writeFileSync(new URL('../data/wikidata-eslesmeler.json', import.meta.url), JSON.stringify(matches, null, 2) + '\n');
console.log(`eşleşen: ${Object.keys(matches).length}/${names.length}`);

// 2) Wider open list: non-profits in Türkiye with an official website. One light query per type
//    (direct P31, no subclass traversal) so each stays well under the 60 s Wikidata limit.
const TYPES = { Q48204: 'Dernek', Q157031: 'Vakıf', Q163740: 'Kâr amacı gütmeyen kuruluş', Q79913: 'Sivil toplum kuruluşu', Q2101564: 'Hayır kurumu' };
const wide = [];
for (const [qid, typeLabel] of Object.entries(TYPES)) {
  const rows = await sparql(`
    SELECT ?item ?itemLabel ?website ?cityLabel ?inception WHERE {
      ?item wdt:P31 wd:${qid} ; wdt:P17 wd:Q43 ; wdt:P856 ?website .
      OPTIONAL { ?item wdt:P159 ?city . }
      OPTIONAL { ?item wdt:P571 ?inception . }
      FILTER NOT EXISTS { ?item wdt:P576 ?dissolved . }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en". }
    } LIMIT 3000`);
  console.log(`${typeLabel}: ${rows ? rows.length : 'zaman aşımı'}`);
  for (const r of rows ?? []) wide.push({ ...r, typeLabel: { value: typeLabel } });
  await sleep(1000);
}
const byId = new Map();
for (const b of wide) {
  const qid = v(b, 'item').split('/').pop();
  const label = v(b, 'itemLabel');
  if (!label || /^Q\d+$/.test(label)) continue;
  const prev = byId.get(qid);
  if (prev) continue;
  byId.set(qid, {
    wikidata: qid,
    ad: label,
    tur: v(b, 'typeLabel'),
    sehir: v(b, 'cityLabel').replace(/^Q\d+$/, ''),
    kurulus_yili: v(b, 'inception').slice(0, 4),
    web_sitesi: v(b, 'website'),
  });
}
const list = [...byId.values()].sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
const COLS = ['wikidata', 'ad', 'tur', 'sehir', 'kurulus_yili', 'web_sitesi'];
writeFileSync(new URL('../data/wikidata-tr-stk.json', import.meta.url), JSON.stringify(list, null, 2) + '\n');
writeFileSync(
  new URL('../data/wikidata-tr-stk.csv', import.meta.url),
  '﻿' + [COLS.join(','), ...list.map((r) => COLS.map((c) => esc(r[c])).join(','))].join('\n') + '\n',
);
console.log(`wikidata-tr-stk: ${list.length} kuruluş`);
