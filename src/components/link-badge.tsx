// src/components/link-badge.tsx
import type { LinkScope, LinkStatus, LinkType } from '@/lib/database.types';
import { countryName, LINK_TYPES, SCOPE_LABELS, STATUS_LABELS } from '@/lib/links';

/** Platform colours (no third-party logo files): recognisable at a glance, safe to ship. */
const TYPE_COLORS: Record<LinkType, string> = {
  telegram: 'bg-sky-500 text-white',
  whatsapp: 'bg-green-600 text-white',
  slack: 'bg-purple-700 text-white',
  facebook: 'bg-blue-600 text-white',
  skool: 'bg-amber-400 text-black',
  youtube: 'bg-red-600 text-white',
  website: 'bg-slate-700 text-white',
  email: 'bg-brand-600 text-white',
  form: 'bg-teal-600 text-white',
  phone: 'bg-emerald-600 text-white',
  instagram: 'bg-gradient-to-br from-amber-400 via-pink-500 to-purple-600 text-white',
  x: 'bg-black text-white',
  linkedin: 'bg-sky-700 text-white',
  discord: 'bg-indigo-500 text-white',
  tiktok: 'bg-neutral-900 text-white',
};

export function LinkTypeBadge({ type, size = 'md' }: { type: LinkType; size?: 'sm' | 'md' }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-xl font-bold ${TYPE_COLORS[type]} ${size === 'sm' ? 'size-8 text-[10px]' : 'size-10 text-xs'}`}
    >
      {LINK_TYPES[type].badge}
    </span>
  );
}

export function LocationLabel({
  scope,
  countryCode,
  city,
}: {
  scope: LinkScope;
  countryCode: string | null;
  city: string | null;
}) {
  const place =
    scope === 'international' ? null : scope === 'national' ? countryName(countryCode) : `${city}, ${countryName(countryCode)}`;
  return (
    <span className="text-xs text-muted">
      {SCOPE_LABELS[scope]}
      {place ? ` · ${place}` : ''}
    </span>
  );
}

const STATUS_STYLES: Record<LinkStatus, string> = {
  pending: 'bg-amber-50 text-amber-700',
  approved: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-red-50 text-red-700',
};

export function StatusBadge({ status }: { status: LinkStatus }) {
  return <span className={`rounded px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}>{STATUS_LABELS[status]}</span>;
}
