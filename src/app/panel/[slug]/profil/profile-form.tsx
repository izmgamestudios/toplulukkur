// src/app/panel/[slug]/profil/profile-form.tsx
'use client';

import { useActionState, useState } from 'react';
import { FormMessage } from '@/components/form-message';
import { LocationPicker } from '@/components/map/location-picker';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState } from '@/lib/domain';
import { consentTemplate, waiverTemplate } from '@/lib/safety';
import { updateProfile } from './actions';

const TIERS = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024];

type Profile = {
  slug: string;
  name: string;
  description: string | null;
  about: string | null;
  cover_url: string | null;
  size_tier: number | null;
  waiver_text: string | null;
  consent_text: string | null;
  city: string | null;
  country_code: string | null;
  lat: number | null;
  lng: number | null;
};

export function ProfileForm({ profile, canEdit }: { profile: Profile; canEdit: boolean }) {
  const [state, formAction] = useActionState(updateProfile.bind(null, profile.slug), initialFormState);
  const [tier, setTier] = useState<string>(profile.size_tier ? String(profile.size_tier) : '');
  const [waiver, setWaiver] = useState(profile.waiver_text ?? '');
  const [consent, setConsent] = useState(profile.consent_text ?? '');
  const [cover, setCover] = useState(profile.cover_url ?? '');
  const input = 'w-full rounded-xl border border-line bg-white px-3 py-2 text-sm disabled:bg-canvas';

  return (
    <form action={formAction} className="space-y-5">
      <fieldset disabled={!canEdit} className="space-y-5">
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="mb-3 font-semibold">Topluluk sayfası</h2>
          <div className="space-y-3">
            <label className="block text-sm">
              Kısa açıklama
              <input name="description" defaultValue={profile.description ?? ''} maxLength={500} className={`${input} mt-1`} />
            </label>
            <label className="block text-sm">
              Kapak görseli URL
              <input name="cover_url" value={cover} onChange={(e) => setCover(e.target.value.trim())} placeholder="https://…/kapak.jpg" className={`${input} mt-1`} />
            </label>
            {/^https:\/\/\S+$/i.test(cover) ? (
              // eslint-disable-next-line @next/next/no-img-element -- live preview of the founder's https URL
              <img src={cover} alt="Kapak önizleme" referrerPolicy="no-referrer" className="aspect-[3/1] w-full rounded-xl border border-line object-cover" />
            ) : null}
            <label className="block text-sm">
              Hakkımızda
              <textarea name="about" defaultValue={profile.about ?? ''} maxLength={5000} rows={6} className={`${input} mt-1`} />
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-semibold">Konum</h2>
          <p className="mt-1 text-sm text-muted">Topluluğun haritada ve ana sayfada bu konumla görünür.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_120px]">
            <label className="block text-sm">
              Şehir
              <input name="city" defaultValue={profile.city ?? ''} maxLength={80} placeholder="Sakarya" className={`${input} mt-1`} />
            </label>
            <label className="block text-sm">
              Ülke kodu
              <input name="country_code" defaultValue={profile.country_code ?? 'TR'} maxLength={2} placeholder="TR" className={`${input} mt-1 uppercase`} />
            </label>
          </div>
          <div className="mt-3">
            <LocationPicker
              initial={profile.lat !== null && profile.lng !== null ? { lat: profile.lat, lng: profile.lng } : null}
              label="Haritada topluluğun yeri"
              hint="Haritaya tıklayarak işaretle. Çevrim içi bir topluluksa boş bırakabilirsin."
            />
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-semibold">Katılımcı ölçeği</h2>
          <p className="mt-1 text-sm text-muted">Hedeflediğin topluluk büyüklüğü. Feragatname şablonu bu ölçeğe göre ayarlanır.</p>
          <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Katılımcı ölçeği">
            {TIERS.map((t) => (
              <label key={t} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm tabular-nums ${tier === String(t) ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white'}`}>
                <input type="radio" name="size_tier" value={t} checked={tier === String(t)} onChange={() => setTier(String(t))} className="sr-only" />
                {t}
              </label>
            ))}
            <label className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${tier === '' ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}>
              <input type="radio" name="size_tier" value="" checked={tier === ''} onChange={() => setTier('')} className="sr-only" />
              Belirtme
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Gönüllü katılım feragatnamesi</h2>
            <button type="button" onClick={() => setWaiver(waiverTemplate(tier ? Number(tier) : null, profile.name))} className="rounded-lg border border-line px-3 py-1 text-xs font-semibold hover:bg-canvas">
              {tier ? `${tier} kişilik şablonu doldur` : 'Şablonu doldur'}
            </button>
          </div>
          <p className="mt-1 text-sm text-muted">Doluysa katılım formunda onay kutusu çıkar; onaylamadan katılım alınmaz.</p>
          <textarea name="waiver_text" value={waiver} onChange={(e) => setWaiver(e.target.value)} maxLength={10000} rows={10} className={`${input} mt-3 font-mono text-xs`} />
        </section>

        <section className="rounded-2xl border border-line bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Açık rıza metni (KVKK)</h2>
            <button type="button" onClick={() => setConsent(consentTemplate(profile.name))} className="rounded-lg border border-line px-3 py-1 text-xs font-semibold hover:bg-canvas">
              Şablonu doldur
            </button>
          </div>
          <p className="mt-1 text-sm text-muted">Katılım formunda iletişim izninin yanında gösterilir.</p>
          <textarea name="consent_text" value={consent} onChange={(e) => setConsent(e.target.value)} maxLength={10000} rows={5} className={`${input} mt-3 text-sm`} />
          <p className="mt-2 text-xs text-muted">Şablonlar hukuki danışmanlık değildir; topluluğuna göre düzenle, gerekirse bir hukukçuya danış.</p>
        </section>
      </fieldset>

      {canEdit ? (
        <div className="sm:w-48">
          <SubmitButton pendingLabel="Kaydediliyor…">Kaydet</SubmitButton>
        </div>
      ) : (
        <p className="text-sm text-muted">Bu ayarları yalnızca kurucu ve yöneticiler değiştirebilir.</p>
      )}
      <FormMessage state={state} />
    </form>
  );
}
