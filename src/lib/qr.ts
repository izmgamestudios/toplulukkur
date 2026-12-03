// src/lib/qr.ts
import 'server-only';
import QRCode from 'qrcode';
import { getPublicEnv } from '@/lib/env';

export const JOIN_SOURCES = ['qr', 'link-dizini', 'harita'] as const;
export type JoinSource = (typeof JOIN_SOURCES)[number];

/** Public join URL of a community; `source` is stored as a contact tag (allowlisted in SQL). */
export function joinUrl(slug: string, source?: JoinSource): string {
  const url = new URL(`/c/${encodeURIComponent(slug)}`, getPublicEnv().siteUrl);
  if (source) url.searchParams.set('kaynak', source);
  return url.toString();
}

const QR_OPTIONS = {
  errorCorrectionLevel: 'M' as const,
  margin: 2,
  color: { dark: '#1c1917', light: '#ffffff' },
};

export function qrSvg(text: string): Promise<string> {
  return QRCode.toString(text, { ...QR_OPTIONS, type: 'svg' });
}

export function qrPng(text: string, size: number): Promise<Buffer> {
  return QRCode.toBuffer(text, { ...QR_OPTIONS, type: 'png', width: size });
}
