// src/app/layout.tsx
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { BottomNav, BottomNavFallback } from '@/components/nav/bottom-nav';
import { MegaMenu } from '@/components/nav/mega-menu';
import { SiteFooter } from '@/components/site-footer';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Topluluk Kur — Topluluk kurmayı, kendi topluluğunu kurarak öğren',
    template: '%s · Topluluk Kur',
  },
  description:
    'Topluluk Kur; hedef kitle, üye, müşteri, danışan ve ekibini tek panelden yönettiğin, topluluk kurmayı uygulayarak öğrendiğin bir kurucular ekosistemidir.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#d9480f',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="tr" className="h-full antialiased">
      <body className="flex min-h-full flex-col pb-[calc(64px+env(safe-area-inset-bottom))] md:pb-0">
        <a
          href="#icerik"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2"
        >
          İçeriğe geç
        </a>
        <header className="relative z-40 border-b border-line bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <span
                aria-hidden="true"
                className="grid size-8 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white"
              >
                TK
              </span>
              Topluluk Kur
            </Link>
            <nav aria-label="Ana menü" className="flex-1">
              <MegaMenu />
            </nav>
            <div className="flex items-center gap-2 text-sm">
              <Link href="/panel" className="hidden rounded-lg px-3 py-2 hover:bg-canvas md:inline-block">
                Panel
              </Link>
              <Link href="/giris" className="rounded-lg bg-ink px-3 py-2 font-medium text-white hover:bg-black">
                Giriş yap
              </Link>
            </div>
          </div>
        </header>
        <div id="icerik" className="flex-1">
          {children}
        </div>
        <SiteFooter />
        <Suspense fallback={<BottomNavFallback />}>
          <BottomNav />
        </Suspense>
      </body>
    </html>
  );
}
