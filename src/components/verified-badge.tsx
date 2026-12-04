// src/components/verified-badge.tsx

/** Orange "Onaylı" badge, granted only by platform admins (communities.verified). */
export function VerifiedBadge({ size = 'md', withLabel = false }: { size?: 'sm' | 'md'; withLabel?: boolean }) {
  const dim = size === 'sm' ? 'size-4' : 'size-5';
  return (
    <span className="inline-flex items-center gap-1 align-middle" title="Topluluk Kur tarafından onaylı topluluk">
      <svg viewBox="0 0 24 24" className={`${dim} shrink-0`} aria-hidden="true">
        <path
          fill="#e8590c"
          d="M12 1.5l2.6 1.9 3.2-.2 1 3.1 2.7 1.8-1 3.1 1 3.1-2.7 1.8-1 3.1-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3.1-2.7-1.8 1-3.1-1-3.1 2.7-1.8 1-3.1 3.2.2z"
        />
        <path fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" d="m7.8 12.3 2.8 2.8 5.6-6" />
      </svg>
      {withLabel ? <span className="text-xs font-semibold text-brand-700">Onaylı</span> : <span className="sr-only">Onaylı topluluk</span>}
    </span>
  );
}
