// src/components/edit-dock.tsx
'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/nav/icon';
import type { IconName } from '@/lib/navigation';

/**
 * Bottom-left floating editor for a community page. Rendered only when the server confirmed the
 * viewer is a platform admin or the community's owner/admin/moderator; every target route re-checks.
 */
export function EditDock({ slug, roleLabel }: { slug: string; roleLabel: string }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const base = `/panel/${encodeURIComponent(slug)}`;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !rootRef.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const addItems: { href: string; label: string; icon: IconName }[] = [
    { href: `${base}/icerik`, label: 'Görsel, video ya da duyuru', icon: 'image' },
    { href: `${base}/etkinlikler`, label: 'Etkinlik', icon: 'calendar' },
    { href: `${base}/linkler`, label: 'İletişim kanalı / link', icon: 'link' },
    { href: base, label: 'Kişi (katılımcı, müşteri)', icon: 'users' },
  ];

  return (
    <div ref={rootRef} className="fixed bottom-[calc(76px+env(safe-area-inset-bottom))] left-4 z-50 md:bottom-6">
      {open ? (
        <div className="mb-3 w-72 overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
          <p className="border-b border-line px-4 py-2 text-xs text-muted">
            {roleLabel} olarak düzenliyorsun
          </p>
          <Link href={`${base}/profil`} className="flex items-center gap-3 px-4 py-3 text-sm font-semibold hover:bg-canvas">
            <Icon name="settings" className="size-4" /> Sayfayı düzenle
          </Link>
          <p className="px-4 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Yeni ekle</p>
          <ul>
            {addItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-canvas">
                  <Icon name={item.icon} className="size-4" /> {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href={`${base}/paylas`} className="flex items-center gap-3 border-t border-line px-4 py-3 text-sm hover:bg-canvas">
            <Icon name="qr" className="size-4" /> Paylaş & QR
          </Link>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full bg-ink px-4 py-3 text-sm font-semibold text-white shadow-lg hover:bg-black"
      >
        <Icon name={open ? 'close' : 'settings'} className="size-5" />
        {open ? 'Kapat' : 'Düzenle / Yeni ekle'}
      </button>
    </div>
  );
}
