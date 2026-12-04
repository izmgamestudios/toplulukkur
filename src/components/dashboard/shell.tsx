// src/components/dashboard/shell.tsx
'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { signOut } from '@/app/actions';
import { HelpChat } from '@/components/help-chat';
import { Icon } from '@/components/nav/icon';
import type { IconName } from '@/lib/navigation';

export type ShellItem = { href: string; label: string; icon: IconName; badge?: number | string | null; exact?: boolean };
export type ShellGroup = { label: string; items: ShellItem[] };

const normalise = (value: string) => value.toLocaleLowerCase('tr-TR');

function isActive(pathname: string, item: ShellItem) {
  const path = item.href.split(/[?#]/)[0];
  return item.exact ? pathname === path : pathname === path || pathname.startsWith(`${path}/`);
}

/**
 * Dashboard layout (admin, founder, member): grouped sidebar, Ctrl+K menu search, top actions.
 * The search only filters this sidebar's own destinations; it never queries data.
 */
export function DashboardShell({
  title,
  roleLabel,
  email,
  groups,
  children,
}: {
  title: string;
  roleLabel: string;
  email: string | null;
  groups: ShellGroup[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const results = useMemo(() => {
    const q = normalise(query.trim());
    if (!q) return [];
    return groups.flatMap((g) => g.items.filter((i) => normalise(`${i.label} ${g.label}`).includes(q)).map((i) => ({ ...i, group: g.label })));
  }, [groups, query]);

  const sidebar = (
    <nav aria-label={`${title} menüsü`} className="flex h-full flex-col gap-5 overflow-y-auto px-3 py-4">
      {groups.map((group) => (
        <section key={group.label}>
          <h2 className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">{group.label}</h2>
          <ul className="mt-1 space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item);
              return (
                <li key={`${group.label}-${item.href}`}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${
                      active ? 'bg-brand-50 font-semibold text-brand-700' : 'text-ink hover:bg-canvas'
                    }`}
                  >
                    <Icon name={item.icon} className="size-[18px] shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.badge ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">{item.badge}</span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <Link href="/" className="mt-auto flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted hover:bg-canvas sm:hidden">
        <Icon name="home" className="size-[18px]" /> Siteye dön
      </Link>
    </nav>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-line bg-white px-3 md:px-4">
        <button
          type="button"
          className="rounded-lg p-2 hover:bg-canvas md:hidden"
          aria-label="Menüyü aç"
          aria-expanded={mobileOpen}
          aria-controls="dashboard-sidebar"
          onClick={() => setMobileOpen((v) => !v)}
        >
          <Icon name={mobileOpen ? 'close' : 'menu'} />
        </button>
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold">
          <span aria-hidden="true" className="grid size-8 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">
            TK
          </span>
          <span className="hidden sm:inline">Topluluk Kur</span>
          <span className="hidden text-[10px] font-semibold uppercase tracking-wider text-muted sm:inline">{title}</span>
        </Link>

        <div className="relative mx-auto w-full max-w-xl">
          <label className="relative block">
            <span className="sr-only">Menüde ara</span>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && results[0]) {
                  router.push(results[0].href);
                  setQuery('');
                }
              }}
              placeholder="Menüde ara… (Ctrl+K)"
              className="w-full rounded-full border border-line bg-canvas py-2 pl-9 pr-3 text-sm"
              aria-controls="shell-search-results"
            />
          </label>
          {results.length > 0 ? (
            <ul id="shell-search-results" className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-line bg-white shadow-lg">
              {results.slice(0, 8).map((r) => (
                <li key={`${r.group}-${r.href}`}>
                  <Link href={r.href} onClick={() => setQuery('')} className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-canvas">
                    <Icon name={r.icon} className="size-4 text-muted" />
                    <span className="flex-1">{r.label}</span>
                    <span className="text-xs text-muted">{r.group}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden text-right text-xs leading-tight lg:block">
            <span className="block font-semibold">{roleLabel}</span>
            <span className="block text-muted">{email}</span>
          </span>
          <Link href="/" className="hidden items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-sm hover:bg-canvas sm:flex">
            <Icon name="home" className="size-4" /> Siteye dön
          </Link>
          <form action={signOut}>
            <button type="submit" className="flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-sm hover:bg-canvas">
              <Icon name="logout" className="size-4" /> <span className="hidden sm:inline">Çıkış</span>
            </button>
          </form>
        </div>
      </header>

      <div className="md:grid md:grid-cols-[248px_1fr]">
        <aside id="dashboard-sidebar" className="sticky top-14 hidden h-[calc(100vh-3.5rem)] border-r border-line bg-white md:block">
          {sidebar}
        </aside>
        {mobileOpen ? (
          <div className="fixed inset-0 top-14 z-30 bg-black/30 md:hidden" onClick={() => setMobileOpen(false)}>
            <aside className="h-full w-72 max-w-[85vw] bg-white shadow-xl" onClick={(event) => event.stopPropagation()}>
              {sidebar}
            </aside>
          </div>
        ) : null}
        <main className="min-w-0 px-4 py-6 md:px-8">{children}</main>
      </div>
      <HelpChat />
    </div>
  );
}

export function ShellSkeleton() {
  return (
    <div className="min-h-screen bg-canvas" aria-busy="true">
      <div className="h-14 border-b border-line bg-white" />
      <div className="md:grid md:grid-cols-[248px_1fr]">
        <div className="hidden h-[calc(100vh-3.5rem)] border-r border-line bg-white md:block" />
        <div className="p-8">
          <div className="h-64 animate-pulse rounded-2xl bg-white" />
        </div>
      </div>
    </div>
  );
}

/** Page title block used inside dashboards. */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

/** KPI row, as in the reference design: big number + short label. */
export function StatRow({ stats }: { stats: { label: string; value: number | string; href?: string; tone?: 'warn' }[] }) {
  return (
    <ul className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {stats.map((s) => {
        const body = (
          <>
            <span className={`block text-2xl font-bold tabular-nums ${s.tone === 'warn' ? 'text-amber-700' : ''}`}>{s.value}</span>
            <span className="mt-1 block text-xs text-muted">{s.label}</span>
          </>
        );
        return (
          <li key={s.label}>
            {s.href ? (
              <Link href={s.href} className="block h-full rounded-2xl border border-line bg-white p-4 hover:border-brand-500">
                {body}
              </Link>
            ) : (
              <div className="h-full rounded-2xl border border-line bg-white p-4">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
