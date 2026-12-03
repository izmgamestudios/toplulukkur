// src/app/layout.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Topluluk Kur — Topluluk kurmayı, kendi topluluğunu kurarak öğren',
    template: '%s · Topluluk Kur',
  },
  description:
    'Topluluk Kur; hedef kitle, üye, müşteri, danışan ve ekibini tek panelden yönettiğin, topluluk kurmayı uygulayarak öğrendiğin bir kurucular ekosistemidir.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="tr" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="border-b border-line bg-white">
          <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <span
                aria-hidden="true"
                className="grid size-8 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white"
              >
                TK
              </span>
              Topluluk Kur
            </Link>
            <div className="flex items-center gap-2 text-sm">
              <Link href="/linkler" className="rounded-lg px-3 py-2 hover:bg-canvas">
                Linkler
              </Link>
              <Link href="/panel" className="rounded-lg px-3 py-2 hover:bg-canvas">
                Panel
              </Link>
              <Link
                href="/giris"
                className="rounded-lg bg-ink px-3 py-2 font-medium text-white hover:bg-black"
              >
                Giriş yap
              </Link>
            </div>
          </nav>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="border-t border-line bg-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-sm text-muted sm:flex-row sm:justify-between">
            <span>© Topluluk Kur · IZM Game Studios</span>
            <span>Öğren → Uygula → Paylaş → Mentor ol</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
