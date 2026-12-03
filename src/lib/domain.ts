// src/lib/domain.ts
import { z } from 'zod';
import type { LifecycleStage, MemberRole } from '@/lib/database.types';

export const STAGES = [
  'lead',
  'follower',
  'member',
  'active_member',
  'customer',
  'client',
  'team',
] as const satisfies readonly LifecycleStage[];

export const STAGE_LABELS: Record<LifecycleStage, string> = {
  lead: 'Hedef kitle',
  follower: 'Takipçi',
  member: 'Üye',
  active_member: 'Aktif üye',
  customer: 'Müşteri',
  client: 'Danışan',
  team: 'Ekip',
};

export const ROLE_LABELS: Record<MemberRole, string> = {
  owner: 'Kurucu',
  admin: 'Yönetici',
  moderator: 'Moderatör',
  member: 'Üye',
};

export const STAFF_ROLES: readonly MemberRole[] = ['owner', 'admin', 'moderator'];

export const LEVELS = [
  { min: 0, name: 'Kıvılcım' },
  { min: 100, name: 'Ocak' },
  { min: 300, name: 'Oba' },
  { min: 700, name: 'Kervan' },
  { min: 1500, name: 'Kurucu Usta' },
] as const;

export type LevelInfo = {
  name: string;
  nextName: string | null;
  xp: number;
  /** 0–100, progress toward the next level (100 at max level). */
  progress: number;
  remaining: number;
};

export function levelFor(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  let index = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (safeXp >= LEVELS[i].min) index = i;
  }
  const current = LEVELS[index];
  const next = index + 1 < LEVELS.length ? LEVELS[index + 1] : null;

  if (!next) {
    return { name: current.name, nextName: null, xp: safeXp, progress: 100, remaining: 0 };
  }

  const span = next.min - current.min;
  const progress = Math.min(100, Math.round(((safeXp - current.min) / span) * 100));
  return {
    name: current.name,
    nextName: next.name,
    xp: safeXp,
    progress,
    remaining: next.min - safeXp,
  };
}

export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

const TR_MAP: Record<string, string> = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  ö: 'o',
  ş: 's',
  ü: 'u',
};

/** "Sakarya Yazılım Topluluğu" → "sakarya-yazilim-toplulugu" */
export function slugify(input: string): string {
  return input
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşü]/g, (ch) => TR_MAP[ch] ?? ch)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');
}

/** Prevents open redirects: only same-origin absolute paths are allowed. */
export function safeNextPath(raw: string | null | undefined, fallback = '/panel'): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) {
    return fallback;
  }
  return raw;
}

export const stageSchema = z.enum(STAGES);

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(SLUG_PATTERN, 'Adres 3–40 karakter olmalı; küçük harf, rakam ve tire kullan.');

export const optionalEmailSchema = z
  .string()
  .trim()
  .max(254)
  .transform((value) => (value === '' ? null : value.toLowerCase()))
  .pipe(z.email('Geçerli bir e-posta adresi gir.').nullable());

export const optionalPhoneSchema = z
  .string()
  .trim()
  .max(32, 'Telefon en fazla 32 karakter olabilir.')
  .transform((value) => (value === '' ? null : value));

export type FormState = {
  status: 'idle' | 'success' | 'error';
  message?: string;
};

export const initialFormState: FormState = { status: 'idle' };
