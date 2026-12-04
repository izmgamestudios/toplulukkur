// src/app/panel/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { signOut } from '@/app/actions';
import { requireUser } from '@/lib/auth';
import { ROLE_LABELS } from '@/lib/domain';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { CreateCommunityForm } from './create-community-form';

export const metadata: Metadata = { title: 'Panel' };

export default function PanelPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <Suspense fallback={<PanelSkeleton />}>
        <PanelContent />
      </Suspense>
    </main>
  );
}

async function PanelContent() {
  const user = await requireUser('/panel');
  const supabase = await createSupabaseServerClient();

  const { data: memberships, error } = await supabase
    .from('community_members')
    .select('role, joined_at, communities(id, slug, name, description)')
    .eq('user_id', user.id)
    .order('joined_at', { ascending: false });

  if (error) {
    console.error('[PanelContent]', error.code, error.message);
  }

  const items = (memberships ?? []).filter((m) => m.communities !== null);
  const { data: isAdmin } = await supabase.rpc('is_platform_admin');
  const ownsCommunity = items.some((m) => m.role === 'owner');

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Kurucu paneli</h1>
          <p className="mt-1 text-muted">{user.email}</p>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin ? (
            <Link href="/yonetim" className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-black">
              Yönetim paneli
            </Link>
          ) : null}
        <form action={signOut}>
          <button type="submit" className="rounded-xl border border-line bg-white px-4 py-2 text-sm hover:bg-canvas">
            Çıkış yap
          </button>
        </form>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px]">
        <section aria-labelledby="my-communities">
          <h2 id="my-communities" className="text-lg font-semibold">
            Toplulukların
          </h2>
          {items.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-line bg-white p-8 text-center">
              <p className="font-medium">Henüz bir topluluğun yok.</p>
              <p className="mt-1 text-muted">Kıvılcım adımı: sağdaki formla ilk topluluğunu aç.</p>
            </div>
          ) : (
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {items.map((m) => (
                <li key={m.communities!.id}>
                  <Link
                    href={`/panel/${m.communities!.slug}`}
                    className="block h-full rounded-2xl border border-line bg-white p-5 hover:border-brand-500"
                  >
                    <span className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                      {ROLE_LABELS[m.role]}
                    </span>
                    <h3 className="mt-1 text-lg font-semibold">{m.communities!.name}</h3>
                    {m.communities!.description ? (
                      <p className="mt-1 line-clamp-2 text-sm text-muted">{m.communities!.description}</p>
                    ) : null}
                    <span className="mt-3 block text-sm text-muted">/c/{m.communities!.slug}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="rounded-2xl border border-line bg-white p-6">
          {ownsCommunity ? (
            <>
              <h2 className="text-lg font-semibold">Ücretsiz plan</h2>
              <p className="mt-2 text-sm text-muted">
                Ücretsiz planda 1 topluluk açabilirsin. Birden fazla topluluk için Pro planı Sprint 5’te
                geliyor.
              </p>
            </>
          ) : (
            <>
              <h2 className="text-lg font-semibold">Yeni topluluk kur</h2>
              <p className="mb-4 mt-1 text-sm text-muted">İlk adımın: topluluğunu aç ve adresini al.</p>
              <CreateCommunityForm />
            </>
          )}
        </aside>
      </div>
    </>
  );
}

function PanelSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Panel yükleniyor">
      <div className="h-9 w-64 animate-pulse rounded-lg bg-line" />
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="h-48 animate-pulse rounded-2xl bg-white" />
        <div className="h-72 animate-pulse rounded-2xl bg-white" />
      </div>
    </div>
  );
}
