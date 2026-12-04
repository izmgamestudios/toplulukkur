// src/app/raporlar/inventory-explorer.tsx
'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import type { StkOrganisation } from '@/lib/stk-report';

const normalise = (value: string) => value.toLocaleLowerCase('tr-TR');

/** Searchable, theme-filterable inventory of organisations. */
export function InventoryExplorer({
  organisations,
  themes,
}: {
  organisations: StkOrganisation[];
  themes: { code: string; title: string }[];
}) {
  const [theme, setTheme] = useState<string>('all');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);

  const visible = useMemo(() => {
    const q = normalise(deferredQuery.trim());
    return organisations.filter(
      (o) =>
        (theme === 'all' || o.theme === theme) &&
        (!q || normalise(`${o.name} ${o.legalType} ${o.status} ${o.activity}`).includes(q)),
    );
  }, [organisations, theme, deferredQuery]);

  const themeTitle = new Map(themes.map((t) => [t.code, t.title]));
  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1.5 text-sm ${active ? 'border-brand-600 bg-brand-50 font-semibold' : 'border-line bg-white'}`;

  return (
    <div>
      <label className="block">
        <span className="sr-only">Kuruluşlarda ara</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Kuruluş, statü ya da faaliyet ara (ör. burs, deprem, KYD)"
          className="w-full rounded-xl border border-line bg-white px-4 py-3"
        />
      </label>

      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Tema filtresi">
        <button type="button" className={chip(theme === 'all')} aria-pressed={theme === 'all'} onClick={() => setTheme('all')}>
          Tümü ({organisations.length})
        </button>
        {themes.map((t) => (
          <button
            key={t.code}
            type="button"
            className={chip(theme === t.code)}
            aria-pressed={theme === t.code}
            onClick={() => setTheme(t.code)}
          >
            {t.code} {t.title.split(',')[0]} ({organisations.filter((o) => o.theme === t.code).length})
          </button>
        ))}
      </div>

      <p className="mt-4 text-sm text-muted" aria-live="polite">
        {visible.length} kuruluş gösteriliyor
      </p>

      <ul className="mt-3 grid gap-3 lg:grid-cols-2">
        {visible.map((o) => (
          <li key={`${o.theme}-${o.name}`} className="rounded-2xl border border-line bg-white p-4">
            <p className="text-xs font-semibold text-brand-700">
              {o.theme} · {themeTitle.get(o.theme)}
            </p>
            <h3 className="mt-1 font-semibold">{o.name}</h3>
            <p className="mt-1 text-sm">
              <span className="text-muted">Tür: </span>
              {o.legalType}
            </p>
            {o.status ? (
              <p className="text-sm">
                <span className="text-muted">Statü / işlev: </span>
                {o.status}
              </p>
            ) : null}
            <details className="mt-2">
              <summary className="cursor-pointer text-sm font-medium text-brand-700">2025–2026 faaliyetleri</summary>
              <p className="mt-2 text-sm text-muted">{o.activity}</p>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
