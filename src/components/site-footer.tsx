// src/components/site-footer.tsx
import Link from 'next/link';
import { CONTACT_EMAIL, FACEBOOK_URL, GITHUB_URL, INSTAGRAM_URL, LINKEDIN_PAGE_URL, LINKEDIN_URL, NONPROFIT_NOTE, PHONE_DISPLAY, PHONE_TEL } from '@/lib/site';
import { FOOTER_LINKS } from '@/lib/navigation';

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm md:flex-row md:items-center md:justify-between">
        <nav aria-label="Alt bilgi">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-muted">
            {FOOTER_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="hover:text-ink">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="text-xs text-muted">
          <span className="block font-medium text-ink">{NONPROFIT_NOTE}</span>
          © 2026 Topluluk Kur · IZM Game Studios ·{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-ink">
            {CONTACT_EMAIL}
          </a>{' '}
          ·{' '}
          <a href={PHONE_TEL} className="hover:text-ink">
            {PHONE_DISPLAY}
          </a>{' '}
          ·{' '}
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
            Instagram
          </a>{' '}
          ·{' '}
          <a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
            Facebook
          </a>{' '}
          ·{' '}
          <a href={LINKEDIN_PAGE_URL} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
            LinkedIn sayfası
          </a>{' '}
          ·{' '}
          <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
            LinkedIn
          </a>{' '}
          ·{' '}
          <a href={GITHUB_URL} className="hover:text-ink">
            GitHub
          </a>{' '}
          · Harita © OpenStreetMap
        </p>
      </div>
    </footer>
  );
}
