// src/components/link-badge.tsx
import type { LinkScope, LinkStatus, LinkType } from '@/lib/database.types';
import { countryName, LINK_TYPES, SCOPE_LABELS, STATUS_LABELS } from '@/lib/links';

export function LinkTypeBadge({ type }: { type: LinkType }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-xs font-bold text-brand-700"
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
