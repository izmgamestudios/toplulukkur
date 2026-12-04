// src/components/public-link-list.tsx
import Link from 'next/link';
import type { LinkScope, LinkType } from '@/lib/database.types';
import { LINK_TYPES } from '@/lib/links';
import { LinkTypeBadge, LocationLabel } from './link-badge';
import { VerifiedBadge } from './verified-badge';

export type PublicLink = {
  id: string;
  type: LinkType;
  title: string;
  scope: LinkScope;
  country_code: string | null;
  city: string | null;
  community?: { name: string; slug: string; verified?: boolean } | null;
};

/** Outbound links always go through /go/[id] (approval check + click count). Plain <a>: no prefetch. */
export function PublicLinkList({ links, showCommunity = false }: { links: PublicLink[]; showCommunity?: boolean }) {
  return (
    <ul className="space-y-3">
      {links.map((link) => (
        <li key={link.id} className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4">
          <LinkTypeBadge type={link.type} />
          <div className="min-w-0 flex-1">
            <a
              href={`/go/${link.id}`}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="font-semibold hover:text-brand-700 hover:underline"
            >
              {link.title}
            </a>
            <p className="text-sm text-muted">
              {LINK_TYPES[link.type].label}
              {showCommunity && link.community ? (
                <>
                  {' · '}
                  <Link href={`/c/${link.community.slug}?kaynak=link-dizini`} className="underline">
                    {link.community.name}
                  </Link>
                  {link.community.verified ? <> <VerifiedBadge size="sm" /></> : null}
                </>
              ) : null}
            </p>
            <LocationLabel scope={link.scope} countryCode={link.country_code} city={link.city} />
          </div>
          <a
            href={`/go/${link.id}`}
            target="_blank"
            rel="noopener noreferrer nofollow"
            aria-label={`${link.title} bağlantısını aç`}
            className="shrink-0 rounded-xl border border-line px-3 py-2 text-sm font-medium hover:bg-canvas"
          >
            Aç ↗
          </a>
        </li>
      ))}
    </ul>
  );
}
