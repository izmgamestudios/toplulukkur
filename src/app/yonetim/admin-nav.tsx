// src/app/yonetim/admin-nav.tsx
import Link from 'next/link';

export type AdminTab = 'genel' | 'topluluklar' | 'linkler';

const TABS: { key: AdminTab; href: string; label: string }[] = [
  { key: 'genel', href: '/yonetim', label: 'Genel bakış' },
  { key: 'topluluklar', href: '/yonetim/topluluklar', label: 'Topluluklar' },
  { key: 'linkler', href: '/yonetim/linkler', label: 'Link onayları' },
];

export function AdminHeader({ active, email, pending }: { active: AdminTab; email: string | null; pending?: number }) {
  return (
    <header>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-brand-700">Yönetim paneli</p>
          <h1 className="text-3xl font-bold tracking-tight">Topluluk Kur yönetimi</h1>
        </div>
        {email ? <p className="text-sm text-muted">Platform admini: {email}</p> : null}
      </div>
      <nav aria-label="Yönetim" className="mt-6 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((tab) => (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={tab.key === active ? 'page' : undefined}
            className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium ${
              tab.key === active ? 'border-brand-600 text-ink' : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {tab.label}
            {tab.key === 'linkler' && pending ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">{pending}</span>
            ) : null}
          </Link>
        ))}
      </nav>
    </header>
  );
}
