// src/components/site-footer.tsx
import Link from 'next/link';
import { CONTACT_EMAIL, GITHUB_URL } from '@/lib/site';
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
          © 2026 Topluluk Kur · IZM Game Studios ·{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-ink">
            {CONTACT_EMAIL}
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
