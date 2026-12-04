// src/app/panel/hesap/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { signOut } from '@/app/actions';
import { PageHeader } from '@/components/dashboard/shell';
import { requireUser } from '@/lib/auth';
import { CONTACT_EMAIL } from '@/lib/site';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Hesap ayarları', robots: { index: false } };

export default function AccountPage() {
  return (
    <div className="max-w-3xl">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
        <Account />
      </Suspense>
    </div>
  );
}

async function Account() {
  const user = await requireUser('/panel/hesap');
  const supabase = await createSupabaseServerClient();
  const [{ data: isAdmin }, { data: memberships }] = await Promise.all([
    supabase.rpc('is_platform_admin'),
    supabase.from('community_members').select('role, communities(slug, name)').eq('user_id', user.id),
  ]);
  const owns = (memberships ?? []).some((m) => m.role === 'owner');
  const roleLabel = isAdmin ? 'Platform admini' : owns ? 'Topluluk kurucusu' : 'Üye';
  const deleteMail = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Hesap silme talebi')}&body=${encodeURIComponent(
    `Merhaba, ${user.email ?? ''} adresli Topluluk Kur hesabımın ve kişisel verilerimin silinmesini talep ediyorum.`,
  )}`;

  return (
    <>
      <PageHeader title="Hesap ayarları" subtitle="Giriş bilgilerin, rolün ve verilerin." />
      <div className="space-y-4">
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-semibold">Hesap</h2>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-[160px_1fr]">
            <dt className="text-muted">E-posta</dt>
            <dd>{user.email}</dd>
            <dt className="text-muted">Rol</dt>
            <dd>{roleLabel}</dd>
            <dt className="text-muted">Giriş yöntemi</dt>
            <dd>Şifresiz e-posta bağlantısı</dd>
          </dl>
        </section>

        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-semibold">Topluluklarım</h2>
          {memberships?.length ? (
            <ul className="mt-3 flex flex-wrap gap-2 text-sm">
              {memberships.map((m) =>
                m.communities ? (
                  <li key={m.communities.slug}>
                    <Link href={m.role === 'member' ? `/c/${m.communities.slug}` : `/panel/${m.communities.slug}`} className="rounded-full border border-line px-3 py-1.5 hover:border-brand-500">
                      {m.communities.name}
                    </Link>
                  </li>
                ) : null,
              )}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted">Henüz bir topluluğa katılmadın.</p>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-semibold">Bildirimler</h2>
          <p className="mt-1 text-sm text-muted">
            Başvuru, yeni üye, onay ve etkinlik bildirimleri sitede zil simgesinde görünür.{' '}
            <Link href="/panel/bildirimler" className="font-semibold text-brand-700 underline">
              Tüm bildirimler
            </Link>
          </p>
        </section>

        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-semibold">Verilerim (KVKK)</h2>
          <p className="mt-1 text-sm text-muted">
            Hesabının ve kişisel verilerinin silinmesini isteyebilirsin. Talebin en geç 30 gün içinde sonuçlandırılır.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={deleteMail} className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">
              Hesabımın silinmesini iste
            </a>
            <Link href="/kvkk" className="rounded-xl border border-line px-4 py-2 text-sm hover:bg-canvas">
              Aydınlatma metni
            </Link>
          </div>
        </section>

        <form action={signOut}>
          <button type="submit" className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white">
            Çıkış yap
          </button>
        </form>
      </div>
    </>
  );
}
