// src/app/layout.tsx
import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Topluluk Kur — Yakınındaki toplulukları keşfet, kendininkini kur',
    template: '%s · Topluluk Kur',
  },
  description:
    'Yerel, ulusal ve uluslararası topluluklar tek haritada. Topluluğunu kur; kişilerini, etkinliklerini, içeriklerini ve linklerini tek panelden yönet.',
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
      <body className="min-h-full">{children}</body>
    </html>
  );
}
