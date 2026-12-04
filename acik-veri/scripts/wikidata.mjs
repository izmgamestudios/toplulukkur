// scripts/wikidata.mjs
// Enriches the inventory from Wikidata (CC0) and exports a wider open list of Türkiye-based
// associations, foundations and NGOs. Runs in GitHub Actions (network required):
//   node scripts/wikidata.mjs && node scripts/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { csvCell as esc, slugify } from './lib.mjs';

const UA = 'acik-stk-envanteri/1.0 (https://github.com/izmgamestudios/acik-stk-envanteri)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function sparql(query) {
  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`;
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json' } });
    if (res.ok) return (await res.json()).results.bindings;
    await sleep(2000 * (attempt + 1));
  }
  throw new Error('SPARQL failed');
}

async function search(name) {
  const url = `https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=tr&uselang=tr&limit=5&search=${encodeURIComponent(name)}`;
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) return [];
  return (await res.json()).search?.map((s) => s.id) ?? [];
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
    }`);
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

// 2) Wider open list: non-profits headquartered/located in Türkiye that have an official website.
const wide = await sparql(`
  SELECT DISTINCT ?item ?itemLabel ?typeLabel ?website ?cityLabel ?inception WHERE {
    VALUES ?type { wd:Q48204 wd:Q157031 wd:Q163740 wd:Q79913 wd:Q2101564 }
    ?item wdt:P31/wdt:P279* ?type ;
          wdt:P17 wd:Q43 ;
          wdt:P856 ?website .
    OPTIONAL { ?item wdt:P159 ?city . }
    OPTIONAL { ?item wdt:P571 ?inception . }
    FILTER NOT EXISTS { ?item wdt:P576 ?dissolved . }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en". }
  } LIMIT 5000`);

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
