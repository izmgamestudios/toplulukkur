// src/components/nav/top-nav.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isActivePath, NAV_LINKS } from '@/lib/navigation';

/** Desktop primary links (md+). Must render inside <Suspense> (usePathname). */
export function TopNav() {
  return <TopNavView pathname={usePathname()} />;
}

export function TopNavFallback() {
  return <TopNavView pathname={null} />;
}

function TopNavView({ pathname }: { pathname: string | null }) {
  return (
    <ul className="hidden items-center gap-1 md:flex">
      {NAV_LINKS.map((link) => {
        const active = pathname !== null && isActivePath(pathname, link.href);
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={active ? 'page' : undefined}
              className={`rounded-lg px-3 py-2 text-sm font-medium ${active ? 'bg-canvas text-ink' : 'text-muted hover:text-ink'}`}
            >
              {link.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
