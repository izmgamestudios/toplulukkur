// src/components/nav/mega-menu.tsx
'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { MEGA_MENU } from '@/lib/navigation';
import { Icon } from './icon';

/**
 * Desktop mega menu (md+). Disclosure pattern: each trigger is a button with aria-expanded
 * controlling a full-width panel. Closes on Escape, outside click and link click.
 */
export function MegaMenu() {
  const [open, setOpen] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        const trigger = document.getElementById(`mega-trigger-${open}`);
        setOpen(null);
        trigger?.focus();
      }
    };
    const onClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  const group = MEGA_MENU.find((g) => g.key === open);

  return (
    <div ref={rootRef} className="hidden md:block">
      <ul className="flex items-center gap-1">
        {MEGA_MENU.map((g) => (
          <li key={g.key}>
            <button
              id={`mega-trigger-${g.key}`}
              type="button"
              aria-expanded={open === g.key}
              aria-controls={`mega-panel-${g.key}`}
              onClick={() => setOpen((current) => (current === g.key ? null : g.key))}
              className={`flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium hover:bg-canvas ${
                open === g.key ? 'bg-canvas' : ''
              }`}
            >
              {g.label}
              <Icon name="chevron" className={`size-4 transition ${open === g.key ? 'rotate-180' : ''}`} />
            </button>
          </li>
        ))}
      </ul>

      {group ? (
        <div
          id={`mega-panel-${group.key}`}
          className="absolute inset-x-0 top-full z-40 border-b border-line bg-white shadow-lg"
        >
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-[260px_1fr]">
            <div>
              <p className="text-lg font-semibold">{group.label}</p>
              <p className="mt-1 text-sm text-muted">{group.intro}</p>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {group.items.map((item) => (
                <li key={item.title}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(null)}
                    className="block rounded-xl p-3 hover:bg-canvas"
                  >
                    <span className="block font-medium">{item.title}</span>
                    <span className="block text-sm text-muted">{item.description}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}
