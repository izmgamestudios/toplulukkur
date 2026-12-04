// src/app/yonetim/uyeler/[userId]/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { PageHeader } from '@/components/dashboard/shell';
import type { AdminMemberCommunityRow, AdminMemberRow } from '@/lib/database.types';
import { requireAdmin } from '../../admin-context';
import { AdminRoleForm, CommunityRoleForm, EditMemberForm, SuspendForm } from './member-forms';

export const metadata: Metadata = { title: 'Üye yönetimi · Yönetim', robots: { index: false } };

export default function AdminMemberPage({ params }: PageProps<'/yonetim/uyeler/[userId]'>) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
      <Member params={params} />
    </Suspense>
  );
}

const ROLE_LABEL = { owner: 'Kurucu', admin: 'Yönetici', moderator: 'Moderatör', member: 'Üye' } as const;

async function Member({ params }: { params: PageProps<'/yonetim/uyeler/[userId]'>['params'] }) {
  const { userId } = await params;
  if (!z.uuid().safeParse(userId).success) notFound();

  const { supabase, user } = await requireAdmin(`/yonetim/uyeler/${userId}`);
  const [{ data: found }, { data: communities }] = await Promise.all([
    supabase.rpc('admin_member', { p_user: userId }),
    supabase.rpc('admin_member_communities', { p_user: userId }),
  ]);
  const member = ((found ?? []) as AdminMemberRow[])[0] ?? null;
  if (!member) notFound();

  const rows = (communities ?? []) as AdminMemberCommunityRow[];
  const isSelf = user.id === userId;

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/yonetim/uyeler" className="text-brand-700 underline">
          ← Üyeler
        </Link>
      </p>
      <PageHeader title={member.display_name ?? member.email} subtitle={`${member.email}${member.username ? ` · @${member.username}` : ''}`} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold">Bilgiler</h2>
          <EditMemberForm userId={userId} displayName={member.display_name ?? ''} username={member.username ?? ''} />
        </section>

        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="mb-1 text-sm font-semibold">Platform rolü</h2>
          <p className="mb-3 text-xs text-muted">
            Platform admini tüm toplulukları, üyeleri ve onayları yönetir. Yetkiyi yalnızca güvendiğin kişilere ver.
          </p>
          <AdminRoleForm userId={userId} isAdmin={member.is_admin} disabled={isSelf} />

          <h2 className="mb-1 mt-6 text-sm font-semibold">Hesap durumu</h2>
          <p className="mb-3 text-xs text-muted">
            Askıya alınan üye giriş yapamaz; toplulukları ve içerikleri silinmez.
            {member.suspended_reason ? ` Gerekçe: ${member.suspended_reason}` : ''}
          </p>
          <SuspendForm userId={userId} suspended={Boolean(member.suspended_at)} disabled={isSelf || member.is_admin} />
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold">Topluluk rolleri</h2>
          {rows.length === 0 ? (
            <p className="text-sm text-muted">Bu üyenin topluluk üyeliği yok.</p>
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((c) => (
                <li key={c.community_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <Link href={`/panel/${c.slug}`} className="font-medium underline">
                    {c.name}
                  </Link>
                  {c.role === 'owner' ? (
                    <span className="text-sm text-muted">{ROLE_LABEL.owner} (değiştirilemez)</span>
                  ) : (
                    <CommunityRoleForm userId={userId} communityId={c.community_id} role={c.role} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
