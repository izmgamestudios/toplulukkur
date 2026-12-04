// src/app/panel/[slug]/profil/page.tsx
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getCommunityContext } from '../community-context';
import { CommunityHeader } from '../community-header';
import { ProfileForm } from './profile-form';

export const metadata: Metadata = { title: 'Profil & kurallar' };

export default function CommunityProfilePage({ params }: PageProps<'/panel/[slug]/profil'>) {
  return (
    <div className="max-w-[1000px]">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
        <ProfileTab params={params} />
      </Suspense>
    </div>
  );
}

async function ProfileTab({ params }: { params: PageProps<'/panel/[slug]/profil'>['params'] }) {
  const { slug } = await params;
  const ctx = await getCommunityContext(slug, '/profil');
  return (
    <>
      <CommunityHeader ctx={ctx} active="profil" />
      <div className="mt-6">
        <ProfileForm profile={ctx.community} canEdit={ctx.canDelete} />
      </div>
    </>
  );
}
