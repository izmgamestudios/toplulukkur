// src/components/nav/mega-menu.tsx
'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { groupNavItems, type NavItem } from '@/lib/navigation';
import { Icon } from './icon';

/** Thumbnail if the admin set an image URL, otherwise the chosen icon. */
export function NavThumb({ item }: { item: Pick<NavItem, 'icon' | 'image_url' | 'title'> }) {
  if (item.image_url) {
    return (
      // Admin-provided external image: plain <img>, no referrer, lazy.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={item.image_url} alt="" width={40} height={40} loading="lazy" referrerPolicy="no-referrer" className="size-10 shrink-0 rounded-lg object-cover" />
    );
  }
  return (
    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
      <Icon name={item.icon ?? 'compass'} />
    </span>
  );
}

/** "Keşfet" mega menu (desktop). Disclosure pattern; closes on Escape, outside click and navigation. */
export function MegaMenu({ items }: { items: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const groups = groupNavItems(items);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        document.getElementById('mega-trigger')?.focus();
      }
    };
    const onClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="hidden md:block">
      <button
        id="mega-trigger"
        type="button"
        aria-expanded={open}
        aria-controls="mega-panel"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium hover:text-ink ${open ? 'bg-canvas text-ink' : 'text-muted'}`}
      >
        Keşfet
        <Icon name="chevron" className={`size-4 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? (
        <div id="mega-panel" className="absolute inset-x-4 top-full z-50 mt-1 rounded-2xl border border-line bg-white p-5 shadow-xl">
          <div className={`grid gap-6 ${groups.length > 1 ? 'md:grid-cols-2' : ''}`}>
            {groups.map((group) => (
              <section key={group.label}>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{group.label}</h2>
                <ul className="grid gap-1 sm:grid-cols-2">
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <Link href={item.href} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl p-2 hover:bg-canvas">
                        <NavThumb item={item} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">{item.title}</span>
                          {item.description ? <span className="block truncate text-xs text-muted">{item.description}</span> : null}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
