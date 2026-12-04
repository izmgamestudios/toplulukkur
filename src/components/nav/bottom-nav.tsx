// src/components/nav/bottom-nav.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BOTTOM_NAV, isActivePath } from '@/lib/navigation';
import { Icon } from './icon';

/** Mobile bottom navigation (< md). Must render inside <Suspense> (usePathname). */
export function BottomNav() {
  return <BottomNavView pathname={usePathname()} />;
}

/** Static fallback for prerendering: same markup, no active item. */
export function BottomNavFallback() {
  return <BottomNavView pathname={null} />;
}

function BottomNavView({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Alt menü"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5 items-end">
        {BOTTOM_NAV.map((item) => {
          const path = item.href.split('#')[0];
          const active = pathname !== null && isActivePath(pathname, path) && !('emphasis' in item && item.emphasis === 'primary');
          if ('emphasis' in item && item.emphasis === 'primary') {
            return (
              <li key={item.href} className="flex justify-center">
                <Link href={item.href} className="-mt-5 flex flex-col items-center gap-0.5 pb-1 text-[11px] font-bold text-brand-700">
                  <span className="grid size-14 place-items-center rounded-full border-4 border-white bg-brand-600 text-white shadow-lg">
                    <Icon name={item.icon} className="size-6" />
                  </span>
                  Topluluk Kur
                </Link>
              </li>
            );
          }
          const join = 'emphasis' in item && item.emphasis === 'join';
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${join ? 'font-bold text-brand-700' : 'font-medium'} ${active ? 'text-brand-700' : join ? '' : 'text-muted'}`}
              >
                <Icon name={item.icon} className="size-6" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
