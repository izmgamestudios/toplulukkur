// src/app/(site)/giris/login-form.tsx
'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { FormMessage } from '@/components/form-message';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState } from '@/lib/domain';
import { sendMagicLink, signInWithPassword, signUpWithPassword } from './actions';

type Mode = 'giris' | 'kayit' | 'baglanti';

const INPUT = 'mt-1 w-full rounded-xl border border-line bg-white px-4 py-3';
const TABS: { id: Mode; label: string }[] = [
  { id: 'giris', label: 'Üye girişi' },
  { id: 'kayit', label: 'Kayıt ol' },
];

export function LoginForm({ next, initialMode = 'giris' }: { next: string; initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);

  return (
    <div>
      <div role="tablist" aria-label="Giriş yöntemi" className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-canvas p-1">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={mode === tab.id}
            onClick={() => setMode(tab.id)}
            className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
              mode === tab.id ? 'bg-white shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {mode === 'giris' ? <PasswordSignIn next={next} onMagic={() => setMode('baglanti')} /> : null}
      {mode === 'kayit' ? <SignUp next={next} /> : null}
      {mode === 'baglanti' ? <MagicLink next={next} onBack={() => setMode('giris')} /> : null}
    </div>
  );
}

function PasswordSignIn({ next, onMagic }: { next: string; onMagic: () => void }) {
  const [state, formAction] = useActionState(signInWithPassword, initialFormState);
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="text-sm font-medium">E-posta ya da kullanıcı adı</span>
        <input name="identifier" required autoComplete="username" autoCapitalize="none" spellCheck={false} className={INPUT} />
      </label>
      <label className="block">
        <span className="flex items-center justify-between text-sm font-medium">
          Şifre
          <Link href="/sifre-sifirla" className="font-normal text-brand-700 underline">
            Şifremi unuttum
          </Link>
        </span>
        <input type="password" name="password" required autoComplete="current-password" className={INPUT} />
      </label>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Giriş yapılıyor…">Giriş yap</SubmitButton>
      <button type="button" onClick={onMagic} className="w-full text-center text-sm text-muted underline">
        Şifresiz, e-postama bağlantı gönder
      </button>
    </form>
  );
}

function SignUp({ next }: { next: string }) {
  const [state, formAction] = useActionState(signUpWithPassword, initialFormState);
  if (state.status === 'success') return <FormMessage state={state} />;
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="text-sm font-medium">Ad soyad</span>
        <input name="displayName" required minLength={2} maxLength={80} autoComplete="name" className={INPUT} />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Kullanıcı adı</span>
        <input
          name="username"
          required
          minLength={3}
          maxLength={30}
          pattern="[a-zA-Z0-9][a-zA-Z0-9_.]{1,28}[a-zA-Z0-9]"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          className={INPUT}
        />
        <span className="mt-1 block text-xs text-muted">3-30 karakter: harf, rakam, nokta ve alt çizgi.</span>
      </label>
      <label className="block">
        <span className="text-sm font-medium">E-posta</span>
        <input type="email" name="email" required autoComplete="email" placeholder="ornek@eposta.com" className={INPUT} />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Şifre</span>
        <input type="password" name="password" required minLength={8} maxLength={72} autoComplete="new-password" className={INPUT} />
        <span className="mt-1 block text-xs text-muted">En az 8 karakter.</span>
      </label>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="terms" required className="mt-1" />
        <span>
          <Link href="/kurallar" className="underline">Topluluk kurallarını</Link> ve{' '}
          <Link href="/kvkk" className="underline">KVKK aydınlatma metnini</Link> okudum, kabul ediyorum.
        </span>
      </label>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Kaydediliyor…">Kayıt ol</SubmitButton>
    </form>
  );
}

function MagicLink({ next, onBack }: { next: string; onBack: () => void }) {
  const [state, formAction] = useActionState(sendMagicLink, initialFormState);
  if (state.status === 'success') return <FormMessage state={state} />;
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="text-sm font-medium">E-posta</span>
        <input type="email" name="email" required autoComplete="email" placeholder="ornek@eposta.com" className={INPUT} />
      </label>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Gönderiliyor…">Giriş bağlantısı gönder</SubmitButton>
      <button type="button" onClick={onBack} className="w-full text-center text-sm text-muted underline">
        Şifreyle giriş yap
      </button>
    </form>
  );
}
