// src/components/nav/account-menu.tsx
'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import { markNotificationsRead, signOut } from '@/app/actions';
import { Icon } from '@/components/nav/icon';

export type BellItem = {
  id: string;
  icon: string;
  title: string;
  body: string | null;
  href: string | null;
  when: string;
  unread: boolean;
};

/** Small accessible popover: closes on outside click and Escape, returns focus to its trigger. */
function Popover({
  label,
  trigger,
  children,
  align = 'right',
}: {
  label: string;
  trigger: ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'right' | 'left';
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
        className="relative grid size-10 place-items-center rounded-full border border-line bg-white hover:bg-canvas"
      >
        {trigger}
      </button>
      {open ? (
        <div
          className={`absolute top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-line bg-white shadow-xl ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {children(() => setOpen(false))}
        </div>
      ) : null}
    </div>
  );
}

export function NotificationBell({ items, unread }: { items: BellItem[]; unread: number }) {
  const [pending, startTransition] = useTransition();
  const unreadIds = items.filter((i) => i.unread).map((i) => i.id);

  return (
    <Popover
      label={unread > 0 ? `Bildirimler, ${unread} okunmamış` : 'Bildirimler'}
      trigger={
        <>
          <Icon name="bell" className="size-5" />
          {unread > 0 ? (
            <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-brand-600 px-1 text-[11px] font-bold leading-5 text-white">
              {unread > 99 ? '99+' : unread}
            </span>
          ) : null}
        </>
      }
    >
      {(close) => (
        <div>
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="font-semibold">Bildirimler</span>
            {unreadIds.length > 0 ? (
              <button
                type="button"
                disabled={pending}
                onClick={() => startTransition(() => markNotificationsRead(unreadIds))}
                className="text-xs font-semibold text-brand-700 hover:underline disabled:opacity-50"
              >
                Okundu say
              </button>
            ) : null}
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted">Henüz bildirimin yok.</p>
          ) : (
            <ul className="max-h-96 overflow-y-auto">
              {items.map((item) => {
                const body = (
                  <>
                    <span aria-hidden="true" className="text-lg leading-none">
                      {item.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm ${item.unread ? 'font-semibold' : ''}`}>{item.title}</span>
                      {item.body ? <span className="block truncate text-xs text-muted">{item.body}</span> : null}
                      <span className="block text-[11px] text-muted">{item.when}</span>
                    </span>
                    {item.unread ? <span aria-label="Okunmamış" className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-600" /> : null}
                  </>
                );
                return (
                  <li key={item.id} className="border-b border-line last:border-0">
                    {item.href ? (
                      <Link
                        href={item.href}
                        onClick={() => {
                          if (item.unread) startTransition(() => markNotificationsRead([item.id]));
                          close();
                        }}
                        className="flex gap-3 px-4 py-3 hover:bg-canvas"
                      >
                        {body}
                      </Link>
                    ) : (
                      <div className="flex gap-3 px-4 py-3">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <Link href="/panel/bildirimler" onClick={close} className="block border-t border-line px-4 py-2.5 text-center text-sm font-semibold text-brand-700 hover:bg-canvas">
            Tüm bildirimler
          </Link>
        </div>
      )}
    </Popover>
  );
}

export function UserMenu({ email, roleLabel, isAdmin }: { email: string | null; roleLabel: string; isAdmin: boolean }) {
  const initial = (email ?? '?').charAt(0).toLocaleUpperCase('tr-TR');
  const item = 'flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-canvas';
  return (
    <Popover label="Hesap menüsü" trigger={<span className="text-sm font-bold text-brand-700">{initial}</span>}>
      {(close) => (
        <div>
          <div className="border-b border-line px-4 py-3">
            <p className="truncate text-sm font-semibold">{email}</p>
            <p className="text-xs text-muted">{roleLabel}</p>
          </div>
          <nav aria-label="Hesap">
            <Link href="/panel" onClick={close} className={item}>
              <Icon name="grid" className="size-4" /> Panelim
            </Link>
            {isAdmin ? (
              <Link href="/yonetim" onClick={close} className={item}>
                <Icon name="shield" className="size-4" /> Yönetim paneli
              </Link>
            ) : null}
            <Link href="/panel/bildirimler" onClick={close} className={item}>
              <Icon name="bell" className="size-4" /> Bildirimler
            </Link>
            <Link href="/panel/hesap" onClick={close} className={item}>
              <Icon name="settings" className="size-4" /> Hesap ayarları
            </Link>
          </nav>
          <form action={signOut} className="border-t border-line">
            <button type="submit" className={`${item} w-full text-left text-red-700`}>
              <Icon name="logout" className="size-4" /> Çıkış yap
            </button>
          </form>
        </div>
      )}
    </Popover>
  );
}
