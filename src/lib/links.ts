// src/lib/links.ts
import { z } from 'zod';
import type { LinkScope, LinkStatus, LinkType } from '@/lib/database.types';

type LinkTypeMeta = {
  label: string;
  /** Two-letter badge shown instead of brand logos (no trademarked artwork). */
  badge: string;
  placeholder: string;
  /** Must mirror public.link_url_valid() in the links migration. */
  pattern: RegExp;
  /** Query/hash are dropped for invite-style links (tracking params break the strict pattern). */
  stripQuery: boolean;
};

const GENERIC_HTTPS =
  /^https:\/\/[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}(:[0-9]{2,5})?(\/\S*)?$/i;

export const LINK_TYPES = {
  telegram: {
    label: 'Telegram',
    badge: 'TG',
    placeholder: 'https://t.me/toplulugun',
    pattern: /^https:\/\/(t\.me|telegram\.me)\/[A-Za-z0-9_+/-]+$/i,
    stripQuery: true,
  },
  whatsapp: {
    label: 'WhatsApp',
    badge: 'WA',
    placeholder: 'https://chat.whatsapp.com/DAVETKODU',
    pattern: /^https:\/\/(chat\.whatsapp\.com|wa\.me|(www\.)?whatsapp\.com\/channel)\/[A-Za-z0-9_/-]+$/i,
    stripQuery: true,
  },
  slack: {
    label: 'Slack',
    badge: 'SL',
    placeholder: 'https://join.slack.com/t/toplulugun/shared_invite/...',
    pattern: /^https:\/\/([a-z0-9-]+\.)?slack\.com\/\S*$/i,
    stripQuery: false,
  },
  facebook: {
    label: 'Facebook',
    badge: 'FB',
    placeholder: 'https://www.facebook.com/groups/toplulugun',
    pattern: /^https:\/\/((www|m|web)\.)?(facebook\.com|fb\.com|fb\.me)\/\S+$/i,
    stripQuery: false,
  },
  skool: {
    label: 'Skool',
    badge: 'SK',
    placeholder: 'https://www.skool.com/toplulugun',
    pattern: /^https:\/\/(www\.)?skool\.com\/\S+$/i,
    stripQuery: false,
  },
  youtube: {
    label: 'YouTube',
    badge: 'YT',
    placeholder: 'https://www.youtube.com/@toplulugun',
    pattern: /^https:\/\/((www|m)\.)?(youtube\.com|youtu\.be)\/\S+$/i,
    stripQuery: false,
  },
  website: {
    label: 'Web sitesi',
    badge: 'WEB',
    placeholder: 'https://toplulugun.org',
    pattern: GENERIC_HTTPS,
    stripQuery: false,
  },
  email: {
    label: 'E-posta',
    badge: '@',
    placeholder: 'iletisim@toplulugun.org',
    pattern: /^mailto:[^@\s/?#]+@[^@\s/?#]+\.[a-z]{2,}$/i,
    stripQuery: true,
  },
  form: {
    label: 'Başvuru formu',
    badge: 'FRM',
    placeholder: 'https://forms.gle/...',
    pattern: GENERIC_HTTPS,
    stripQuery: false,
  },
  phone: {
    label: 'Telefon',
    badge: 'TEL',
    placeholder: '0555 111 22 33',
    pattern: /^tel:\+[0-9]{8,15}$/,
    stripQuery: true,
  },
  instagram: {
    label: 'Instagram',
    badge: 'IG',
    placeholder: '@toplulugun ya da https://instagram.com/toplulugun',
    pattern: /^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9_.]+\/?$/i,
    stripQuery: true,
  },
  x: {
    label: 'X (Twitter)',
    badge: 'X',
    placeholder: '@toplulugun',
    pattern: /^https:\/\/(www\.)?(x\.com|twitter\.com)\/[A-Za-z0-9_]{1,15}\/?$/i,
    stripQuery: true,
  },
  linkedin: {
    label: 'LinkedIn',
    badge: 'IN',
    placeholder: 'https://www.linkedin.com/company/toplulugun',
    pattern: /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/(company|in|groups|school)\/\S+$/i,
    stripQuery: true,
  },
  discord: {
    label: 'Discord',
    badge: 'DC',
    placeholder: 'https://discord.gg/DAVETKODU',
    pattern: /^https:\/\/(discord\.gg|(www\.)?discord\.com\/invite)\/[A-Za-z0-9-]+$/i,
    stripQuery: true,
  },
  tiktok: {
    label: 'TikTok',
    badge: 'TT',
    placeholder: '@toplulugun',
    pattern: /^https:\/\/(www\.)?tiktok\.com\/@[A-Za-z0-9_.]+\/?$/i,
    stripQuery: true,
  },
} as const satisfies Record<LinkType, LinkTypeMeta>;

/** Social handles typed as "@name" become the profile URL of that platform. */
const HANDLE_BASE: Partial<Record<LinkType, (handle: string) => string>> = {
  instagram: (h) => `https://www.instagram.com/${h}`,
  x: (h) => `https://x.com/${h}`,
  tiktok: (h) => `https://www.tiktok.com/@${h}`,
};

/** Turkish-friendly phone normalisation → tel:+<country><number>. */
export function normalizePhone(raw: string): string | null {
  let digits = raw.replace(/^tel:/i, '').replace(/[\s().-]/g, '');
  if (digits.startsWith('00')) digits = `+${digits.slice(2)}`;
  if (/^0\d{10}$/.test(digits)) digits = `+90${digits.slice(1)}`;
  if (/^90\d{10}$/.test(digits)) digits = `+${digits}`;
  if (/^5\d{9}$/.test(digits)) digits = `+90${digits}`;
  return /^\+[0-9]{8,15}$/.test(digits) ? `tel:${digits}` : null;
}

export const LINK_TYPE_KEYS = Object.keys(LINK_TYPES) as LinkType[];

export const LINK_SCOPES = ['local', 'national', 'international'] as const satisfies readonly LinkScope[];

export const SCOPE_LABELS: Record<LinkScope, string> = {
  local: 'Yerel',
  national: 'Ulusal',
  international: 'Uluslararası',
};

export const STATUS_LABELS: Record<LinkStatus, string> = {
  pending: 'Onay bekliyor',
  approved: 'Yayında',
  rejected: 'Reddedildi',
};

/** Curated list for the picker; any ISO 3166-1 alpha-2 code is accepted server side. */
export const COUNTRY_CODES = [
  'TR', 'AZ', 'KZ', 'UZ', 'KG', 'TM', 'CY', 'DE', 'NL', 'BE', 'FR', 'AT', 'CH', 'GB',
  'SE', 'DK', 'NO', 'IT', 'ES', 'BG', 'GR', 'RO', 'BA', 'MK', 'XK', 'GE', 'US', 'CA',
  'AU', 'AE', 'SA', 'QA', 'EG', 'JP',
] as const;

const countryNames = new Intl.DisplayNames(['tr'], { type: 'region' });

export function countryName(code: string | null | undefined): string {
  if (!code) return '';
  try {
    return countryNames.of(code) ?? code;
  } catch {
    return code;
  }
}

export type NormalizeResult = { ok: true; url: string } | { ok: false; error: string };

/**
 * Normalizes user input into the exact shape the database accepts:
 * adds https://, upgrades http, lowercases the host, rejects credentials in URLs,
 * strips tracking query for invite links, and checks the per-platform host allowlist.
 */
export function normalizeLinkUrl(type: LinkType, raw: string): NormalizeResult {
  const meta = LINK_TYPES[type];
  const input = raw.trim();
  if (input === '' || input.length > 2048) {
    return { ok: false, error: 'Bağlantı boş ya da çok uzun.' };
  }

  if (type === 'phone') {
    const tel = normalizePhone(input);
    return tel ? { ok: true, url: tel } : { ok: false, error: 'Geçerli bir telefon numarası gir (ör. 0555 111 22 33).' };
  }

  const handle = HANDLE_BASE[type];
  if (handle && /^@?[A-Za-z0-9_.]{1,30}$/.test(input)) {
    const url = handle(input.replace(/^@/, ''));
    return meta.pattern.test(url) ? { ok: true, url } : { ok: false, error: `Geçerli bir ${meta.label} kullanıcı adı gir.` };
  }

  if (type === 'email') {
    const address = input.replace(/^mailto:/i, '').trim().toLowerCase();
    const candidate = `mailto:${address}`;
    return meta.pattern.test(candidate)
      ? { ok: true, url: candidate }
      : { ok: false, error: 'Geçerli bir e-posta adresi gir (ör. iletisim@ornek.org).' };
  }

  let parsed: URL;
  try {
    const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(input) ? input : `https://${input}`;
    parsed = new URL(withScheme);
  } catch {
    return { ok: false, error: 'Bağlantı biçimi geçersiz.' };
  }

  if (parsed.protocol === 'http:') parsed.protocol = 'https:';
  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Yalnızca https:// bağlantıları kabul edilir.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Kullanıcı adı veya şifre içeren bağlantılar kabul edilmez.' };
  }

  const host = parsed.hostname.toLowerCase();
  const port = parsed.port ? `:${parsed.port}` : '';
  const tail = meta.stripQuery ? '' : `${parsed.search}${parsed.hash}`;
  const url = `https://${host}${port}${parsed.pathname}${tail}`;

  if (!meta.pattern.test(url)) {
    return {
      ok: false,
      error: `Bu bağlantı bir ${meta.label} adresi gibi görünmüyor. Örnek: ${meta.placeholder}`,
    };
  }

  return { ok: true, url };
}

/** Empty string → null; otherwise a finite number within ±limit, rounded to ~10 cm. */
const coordinateSchema = (limit: number) =>
  z
    .string()
    .trim()
    .transform((value, ctx) => {
      if (value === '') return null;
      const number = Number(value);
      if (!Number.isFinite(number) || Math.abs(number) > limit) {
        ctx.addIssue({ code: 'custom', message: 'Harita konumu geçersiz.' });
        return z.NEVER;
      }
      return Math.round(number * 1e6) / 1e6;
    });

export const linkInputSchema = z
  .object({
    type: z.enum(LINK_TYPE_KEYS as [LinkType, ...LinkType[]]),
    title: z.string().trim().min(2, 'Başlık en az 2 karakter olmalı.').max(80, 'Başlık en fazla 80 karakter.'),
    url: z.string(),
    scope: z.enum(LINK_SCOPES),
    countryCode: z
      .string()
      .trim()
      .toUpperCase()
      .transform((value) => (value === '' ? null : value))
      .pipe(z.string().regex(/^[A-Z]{2}$/, 'Ülke kodu geçersiz.').nullable()),
    city: z
      .string()
      .trim()
      .max(80, 'Şehir en fazla 80 karakter.')
      .transform((value) => (value === '' ? null : value)),
    lat: coordinateSchema(90),
    lng: coordinateSchema(180),
  })
  .superRefine((value, ctx) => {
    if (value.scope !== 'international' && !value.countryCode) {
      ctx.addIssue({ code: 'custom', message: 'Yerel ve ulusal linkler için ülke seç.', path: ['countryCode'] });
    }
    if (value.scope === 'local' && (!value.city || value.city.length < 2)) {
      ctx.addIssue({ code: 'custom', message: 'Yerel linkler için şehir yaz.', path: ['city'] });
    }
    if ((value.lat === null) !== (value.lng === null)) {
      ctx.addIssue({ code: 'custom', message: 'Harita konumu eksik. Haritaya tekrar tıkla.', path: ['lat'] });
    }
  })
  .transform((value, ctx) => {
    const normalized = normalizeLinkUrl(value.type, value.url);
    if (!normalized.ok) {
      ctx.addIssue({ code: 'custom', message: normalized.error, path: ['url'] });
      return z.NEVER;
    }
    return {
      type: value.type,
      title: value.title,
      url: normalized.url,
      scope: value.scope,
      // International links carry no location; national links carry no city.
      country_code: value.scope === 'international' ? null : value.countryCode,
      city: value.scope === 'local' ? value.city : null,
      // Map pins only for local links (DB constraint community_links_coords_local).
      lat: value.scope === 'local' ? value.lat : null,
      lng: value.scope === 'local' ? value.lng : null,
    };
  });

export type LinkInput = z.output<typeof linkInputSchema>;
