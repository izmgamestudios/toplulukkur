// src/components/nav/bottom-nav.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BOTTOM_NAV, isActivePath, MEGA_MENU } from '@/lib/navigation';
import { Icon } from './icon';

/** Mobile bottom navigation (< md) with a full menu sheet. Must render inside <Suspense> (usePathname). */
export function BottomNav() {
  const pathname = usePathname();
  return <BottomNavView pathname={pathname} />;
}

/** Static fallback for prerendering: same markup, no active item. */
export function BottomNavFallback() {
  return <BottomNavView pathname={null} />;
}

function BottomNavView({ pathname }: { pathname: string | null }) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  return (
    <>
      {menuOpen ? (
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menü"
          className="fixed inset-0 z-50 flex flex-col bg-white md:hidden"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="font-semibold">Menü</span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg p-2 hover:bg-canvas"
              aria-label="Menüyü kapat"
            >
              <Icon name="close" />
            </button>
          </div>
          <nav aria-label="Mobil menü" className="flex-1 overflow-y-auto px-4 py-4 pb-24">
            {MEGA_MENU.map((group) => (
              <section key={group.key} className="mb-6">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{group.label}</h2>
                <ul className="mt-2 divide-y divide-line rounded-2xl border border-line">
                  {group.items.map((item) => (
                    <li key={item.title}>
                      <Link href={item.href} onClick={() => setMenuOpen(false)} className="block px-4 py-3">
                        <span className="block font-medium">{item.title}</span>
                        <span className="block text-sm text-muted">{item.description}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            <Link
              href="/giris"
              onClick={() => setMenuOpen(false)}
              className="block rounded-xl bg-ink px-4 py-3 text-center font-semibold text-white"
            >
              Giriş yap
            </Link>
          </nav>
        </div>
      ) : null}

      <nav
        aria-label="Alt menü"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <ul className="grid grid-cols-5">
          {BOTTOM_NAV.map((item) => {
            const active = pathname !== null && !menuOpen && isActivePath(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                    active ? 'text-brand-700' : 'text-muted'
                  }`}
                >
                  <Icon name={item.icon} className="size-6" />
                  {item.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((value) => !value)}
              className={`flex w-full flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                menuOpen ? 'text-brand-700' : 'text-muted'
              }`}
            >
              <Icon name="menu" className="size-6" />
              Menü
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
