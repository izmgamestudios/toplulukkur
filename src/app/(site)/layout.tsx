// src/app/(site)/layout.tsx
import Link from 'next/link';
import { Suspense } from 'react';
import { AccountArea, GuestActions } from '@/components/nav/account-area';
import { BottomNav, BottomNavFallback } from '@/components/nav/bottom-nav';
import { MegaMenu } from '@/components/nav/mega-menu';
import { MegaMenuData } from '@/components/nav/mega-menu-data';
import { TopNav, TopNavFallback } from '@/components/nav/top-nav';
import { AdSlot } from '@/components/ads/ad-slot';
import { HelpChat } from '@/components/help-chat';
import { SiteFooter } from '@/components/site-footer';
import { DEFAULT_NAV_ITEMS } from '@/lib/navigation';

export default function SiteLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="flex min-h-screen flex-col pb-[calc(64px+env(safe-area-inset-bottom))] md:pb-0">
      <a
        href="#icerik"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2"
      >
        İçeriğe geç
      </a>
      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
        <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span aria-hidden="true" className="grid size-8 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">
              TK
            </span>
            Topluluk Kur
          </Link>
          <nav aria-label="Ana menü" className="flex flex-1 items-center gap-1">
            <Suspense fallback={<MegaMenu items={DEFAULT_NAV_ITEMS} />}>
              <MegaMenuData />
            </Suspense>
            <Suspense fallback={<TopNavFallback />}>
              <TopNav />
            </Suspense>
          </nav>
          <Suspense fallback={<GuestActions />}>
            <AccountArea />
          </Suspense>
        </div>
      </header>
      <AdSlot slot="header" className="mx-auto w-full max-w-6xl px-4 pt-3" />
      <div id="icerik" className="flex-1">
        {children}
      </div>
      <AdSlot slot="footer" className="mx-auto w-full max-w-6xl px-4 pb-6" />
      <AdSlot slot="popup" />
      <SiteFooter />
      <HelpChat />
      <Suspense fallback={<BottomNavFallback />}>
        <BottomNav />
      </Suspense>
    </div>
  );
}
