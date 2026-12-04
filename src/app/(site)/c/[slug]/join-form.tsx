// src/app/(site)/c/[slug]/join-form.tsx
'use client';

import { useActionState } from 'react';
import { FormMessage } from '@/components/form-message';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState } from '@/lib/domain';
import { joinAsMember, submitJoinRequest } from './actions';

function WaiverCheck({ waiverText }: { waiverText: string }) {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
      <details>
        <summary className="cursor-pointer text-sm font-semibold">Gönüllü katılım feragatnamesi</summary>
        <p className="mt-2 max-h-48 overflow-y-auto whitespace-pre-line text-xs text-ink">{waiverText}</p>
      </details>
      <label className="mt-2 flex items-start gap-2 text-sm">
        <input type="checkbox" name="waiver" required className="mt-1" />
        <span>Feragatnameyi okudum, gönüllü olarak katılıyorum.</span>
      </label>
    </div>
  );
}

/** One-click membership for logged-in users (üye rolü). */
export function MemberJoin({ slug, waiverText }: { slug: string; waiverText: string | null }) {
  const [state, formAction] = useActionState(joinAsMember.bind(null, slug), initialFormState);
  if (state.status === 'success') return <FormMessage state={state} />;
  return (
    <form action={formAction} className="space-y-3">
      {waiverText ? <WaiverCheck waiverText={waiverText} /> : null}
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Katılıyor…">Hesabımla üye ol</SubmitButton>
    </form>
  );
}

export function JoinForm({
  slug,
  communityName,
  source,
  waiverText,
  consentText,
}: {
  slug: string;
  communityName: string;
  source?: string;
  waiverText?: string | null;
  consentText?: string | null;
}) {
  const [state, formAction] = useActionState(submitJoinRequest.bind(null, slug), initialFormState);

  if (state.status === 'success') {
    return <FormMessage state={state} />;
  }

  return (
    <form action={formAction} className="space-y-4">
      {source ? <input type="hidden" name="source" value={source} /> : null}
      {/* Honeypot: hidden from humans and assistive tech */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Web sitesi
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <label className="block">
        <span className="text-sm font-medium">Ad soyad</span>
        <input
          name="fullName"
          required
          minLength={2}
          maxLength={120}
          autoComplete="name"
          className="mt-1 w-full rounded-xl border border-line bg-white px-4 py-3"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium">E-posta</span>
        <input
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          className="mt-1 w-full rounded-xl border border-line bg-white px-4 py-3"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Telefon (isteğe bağlı)</span>
        <input
          name="phone"
          type="tel"
          maxLength={32}
          autoComplete="tel"
          className="mt-1 w-full rounded-xl border border-line bg-white px-4 py-3"
        />
      </label>
      <label className="flex items-start gap-2 text-sm text-muted">
        <input type="checkbox" name="consent" required className="mt-1" />
        <span>
          Kişisel verilerimin {communityName} topluluğu tarafından iletişim ve topluluk faaliyetleri
          amacıyla işlenmesine ilişkin{' '}
          <a href="/kvkk" target="_blank" rel="noopener" className="text-brand-700 underline">
            aydınlatma metnini
          </a>{' '}
          okudum ve açık rıza veriyorum.
        </span>
      </label>
      {consentText ? (
        <details className="text-xs text-muted">
          <summary className="cursor-pointer">Topluluğun açık rıza metni</summary>
          <p className="mt-1 whitespace-pre-line">{consentText}</p>
        </details>
      ) : null}
      {waiverText ? <WaiverCheck waiverText={waiverText} /> : null}
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Gönderiliyor…">Topluluğa katıl</SubmitButton>
    </form>
  );
}
