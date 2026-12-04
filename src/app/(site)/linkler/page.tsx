// src/app/linkler/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PublicLinkList, type PublicLink } from '@/components/public-link-list';
import type { LinkScope, LinkType } from '@/lib/database.types';
import { COUNTRY_CODES, countryName, LINK_SCOPES, LINK_TYPE_KEYS, LINK_TYPES, SCOPE_LABELS } from '@/lib/links';
import { SetupPending } from '@/components/setup-pending';
import { hasSupabaseEnv } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Topluluğa katıl',
  description: 'Yerel, ulusal ve uluslararası toplulukların onaylı kayıt formları, web siteleri, iletişim bilgileri ve sosyal medya kanalları.',
};

export default function LinksDirectoryPage({ searchParams }: PageProps<'/linkler'>) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Topluluğa katıl</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Resmi, yerel, ulusal ve uluslararası toplulukların onaylı kayıt formları, web siteleri, e-posta, telefon ve sosyal
        medya kanalları. Konuma ve platforma göre filtrele.
      </p>
      <Suspense fallback={<div className="mt-8 h-64 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
        <Directory searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

async function Directory({ searchParams }: { searchParams: PageProps<'/linkler'>['searchParams'] }) {
  const params = await searchParams;
  const typeParam = first(params.tur);
  const scopeParam = first(params.kapsam);
  const countryParam = first(params.ulke)?.toUpperCase();
  const cityParam = first(params.sehir)?.trim().slice(0, 80);
  const notFoundError = first(params.hata) === 'bulunamadi';

  const type = LINK_TYPE_KEYS.includes(typeParam as LinkType) ? (typeParam as LinkType) : undefined;
  const scope = LINK_SCOPES.includes(scopeParam as LinkScope) ? (scopeParam as LinkScope) : undefined;
  const country = countryParam && /^[A-Z]{2}$/.test(countryParam) ? countryParam : undefined;
  const city = cityParam && cityParam.length >= 2 ? cityParam : undefined;

  if (!hasSupabaseEnv()) {
    return (
      <div className="mt-8">
        <SetupPending what="Onaylı topluluk linkleri" />
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from('community_links')
    .select('id, type, title, scope, country_code, city, communities(name, slug, verified)')
    .eq('status', 'approved')
    .order('scope')
    .order('created_at', { ascending: false })
    .limit(200);

  if (type) query = query.eq('type', type);
  if (scope) query = query.eq('scope', scope);
  if (country) query = query.eq('country_code', country);
  // ilike with escaped wildcards: user input never becomes a pattern.
  if (city) query = query.ilike('city', `%${city.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`);

  const { data, error } = await query;
  if (error) console.error('[LinksDirectory]', error.code, error.message);

  const links: PublicLink[] = (data ?? []).map((row) => ({
    id: row.id,
    type: row.type,
    title: row.title,
    scope: row.scope,
    country_code: row.country_code,
    city: row.city,
    community: row.communities,
  }));

  const selectClass = 'rounded-xl border border-line bg-white px-3 py-2.5';

  return (
    <>
      {notFoundError ? (
        <p role="alert" className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Bu link artık yayında değil ya da onay bekliyor.
        </p>
      ) : null}

      <form method="get" className="mt-8 grid gap-3 rounded-2xl border border-line bg-white p-4 sm:grid-cols-5">
        <select name="kapsam" defaultValue={scope ?? ''} aria-label="Kapsam" className={selectClass}>
          <option value="">Tüm kapsamlar</option>
          {LINK_SCOPES.map((value) => (
            <option key={value} value={value}>
              {SCOPE_LABELS[value]}
            </option>
          ))}
        </select>
        <select name="ulke" defaultValue={country ?? ''} aria-label="Ülke" className={selectClass}>
          <option value="">Tüm ülkeler</option>
          {COUNTRY_CODES.map((code) => (
            <option key={code} value={code}>
              {countryName(code)}
            </option>
          ))}
        </select>
        <input name="sehir" defaultValue={city ?? ''} placeholder="Şehir" aria-label="Şehir" maxLength={80} className={selectClass} />
        <select name="tur" defaultValue={type ?? ''} aria-label="Platform" className={selectClass}>
          <option value="">Tüm platformlar</option>
          {LINK_TYPE_KEYS.map((key) => (
            <option key={key} value={key}>
              {LINK_TYPES[key].label}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button type="submit" className="flex-1 rounded-xl bg-brand-600 px-4 py-2.5 font-semibold text-white hover:bg-brand-700">
            Filtrele
          </button>
          <Link href="/linkler" className="rounded-xl border border-line px-3 py-2.5 text-sm hover:bg-canvas">
            Sıfırla
          </Link>
        </div>
      </form>

      <section aria-label="Sonuçlar" className="mt-6">
        {links.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-muted">
            Bu filtrelere uygun onaylı link yok.
          </p>
        ) : (
          <PublicLinkList links={links} showCommunity />
        )}
      </section>
    </>
  );
}
