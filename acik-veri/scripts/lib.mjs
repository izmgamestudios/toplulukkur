// scripts/lib.mjs
const TR = { ç: 'c', ğ: 'g', ı: 'i', i: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

/** URL-safe id from a Turkish organisation name (parenthesised abbreviations dropped). */
export const slugify = (s) =>
  s
    .toLocaleLowerCase('tr-TR')
    .replace(/\(.*?\)/g, ' ')
    .replace(/[çğıiöşüâîû]/g, (c) => TR[c] ?? c)
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');

/** CSV cell with formula-injection guard (cells starting with = + - @ are prefixed). */
export const csvCell = (v) => {
  const s = String(v ?? '');
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
