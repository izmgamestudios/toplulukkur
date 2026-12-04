// src/app/yonetim/uyeler/[userId]/member-forms.tsx
'use client';

import { useActionState } from 'react';
import { FormMessage } from '@/components/form-message';
import { SubmitButton } from '@/components/submit-button';
import type { MemberRole } from '@/lib/database.types';
import { initialFormState } from '@/lib/domain';
import { setCommunityRole, setMemberSuspended, setPlatformAdmin, updateMember } from '../actions';

const INPUT = 'mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm';

export function EditMemberForm({ userId, displayName, username }: { userId: string; displayName: string; username: string }) {
  const [state, action] = useActionState(updateMember, initialFormState);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="userId" value={userId} />
      <label className="block text-sm">
        <span className="font-medium">Ad soyad</span>
        <input name="displayName" defaultValue={displayName} maxLength={80} className={INPUT} />
      </label>
      <label className="block text-sm">
        <span className="font-medium">Kullanıcı adı</span>
        <input name="username" defaultValue={username} maxLength={30} autoCapitalize="none" spellCheck={false} className={INPUT} />
        <span className="mt-1 block text-xs text-muted">Boş bırakılırsa üye yalnızca e-postayla giriş yapar.</span>
      </label>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Kaydediliyor…">Kaydet</SubmitButton>
    </form>
  );
}

export function AdminRoleForm({ userId, isAdmin, disabled }: { userId: string; isAdmin: boolean; disabled: boolean }) {
  const [state, action] = useActionState(setPlatformAdmin, initialFormState);
  if (disabled) return <p className="text-sm text-muted">Kendi admin yetkini buradan değiştiremezsin.</p>;
  return (
    <form
      action={action}
      className="space-y-3"
      onSubmit={(event) => {
        const text = isAdmin ? 'Bu üyenin admin yetkisi kaldırılsın mı?' : 'Bu üye platform admini yapılsın mı? Tüm yönetim yetkilerine sahip olur.';
        if (!window.confirm(text)) event.preventDefault();
      }}
    >
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="isAdmin" value={isAdmin ? 'false' : 'true'} />
      <FormMessage state={state} />
      <SubmitButton variant="secondary" pendingLabel="Uygulanıyor…">
        {isAdmin ? 'Admin yetkisini kaldır' : 'Platform admini yap'}
      </SubmitButton>
    </form>
  );
}

export function SuspendForm({ userId, suspended, disabled }: { userId: string; suspended: boolean; disabled: boolean }) {
  const [state, action] = useActionState(setMemberSuspended, initialFormState);
  if (disabled && !suspended) {
    return <p className="text-sm text-muted">Admin hesapları ve kendi hesabın askıya alınamaz.</p>;
  }
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="suspended" value={suspended ? 'false' : 'true'} />
      {suspended ? null : (
        <label className="block text-sm">
          <span className="font-medium">Gerekçe (isteğe bağlı)</span>
          <input name="reason" maxLength={300} className={INPUT} />
        </label>
      )}
      <FormMessage state={state} />
      <SubmitButton variant="secondary" pendingLabel="Uygulanıyor…">
        {suspended ? 'Askıyı kaldır' : 'Hesabı askıya al'}
      </SubmitButton>
    </form>
  );
}

export function CommunityRoleForm({ userId, communityId, role }: { userId: string; communityId: string; role: MemberRole }) {
  const [state, action] = useActionState(setCommunityRole, initialFormState);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="communityId" value={communityId} />
      <select name="role" defaultValue={role} aria-label="Topluluk rolü" className="rounded-lg border border-line bg-white px-2 py-1.5 text-sm">
        <option value="admin">Yönetici</option>
        <option value="moderator">Moderatör</option>
        <option value="member">Üye</option>
      </select>
      <button type="submit" className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-semibold hover:bg-canvas">
        Uygula
      </button>
      {state.status !== 'idle' ? <span className="w-full"><FormMessage state={state} /></span> : null}
    </form>
  );
}
