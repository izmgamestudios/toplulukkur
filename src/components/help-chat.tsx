// src/components/help-chat.tsx
'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Icon } from '@/components/nav/icon';
import { FAQ, type FaqItem } from '@/lib/faq';
import { CONTACT_EMAIL, FACEBOOK_URL, INSTAGRAM_URL, LINKEDIN_PAGE_URL, LINKEDIN_URL, NONPROFIT_NOTE, PHONE_DISPLAY, PHONE_TEL } from '@/lib/site';

type Msg =
  | { from: 'bot'; text: string; faq?: FaqItem; links?: { href: string; label: string }[]; contact?: boolean }
  | { from: 'user'; text: string };

const QUICK = [
  { label: 'Topluluk nasıl kurulur?', q: 'topluluk nasıl kurulur' },
  { label: 'Topluluğa nasıl katılırım?', q: 'topluluğa katıl' },
  { label: 'Girişimim için müşteri topluluğu', q: 'müşteri topluluğu girişim' },
  { label: 'Ücretli mi?', q: 'ücret' },
  { label: 'Şikayet / güvenlik', q: 'şikayet taciz' },
  { label: 'İletişim', q: 'iletişim' },
];

/** Static intents that point to pages rather than FAQ entries. */
const INTENTS: { words: string[]; text: string; links: { href: string; label: string }[]; contact?: boolean }[] = [
  {
    words: ['kur', 'aç', 'oluştur', 'başlat', 'kurulur'],
    text: 'Giriş yapıp panelinden ücretsiz topluluğunu açabilirsin. Adını ve adresini seç; profil, konum ve kurallarını doldur. Ekibimiz inceleyip onaylayınca topluluğun herkese açılır.',
    links: [{ href: '/panel', label: 'Topluluğunu kur' }],
  },
  {
    words: ['katıl', 'katılım', 'üye', 'bul', 'keşfet', 'yakın'],
    text: 'Onaylı toplulukları, resmi kuruluşları ve kanallarını “Topluluğa katıl” sayfasında, yakınındakileri haritada bulabilirsin.',
    links: [
      { href: '/linkler', label: 'Topluluğa katıl' },
      { href: '/harita', label: 'Harita' },
    ],
  },
  {
    words: ['şikayet', 'taciz', 'zorbalık', 'ırkçılık', 'dolandırıcılık', 'güvenlik', 'mağdur', 'acil'],
    text: 'Üzgünüz, böyle bir şey yaşadıysan bize hemen bildir. Can güvenliğin tehlikedeyse önce 112’yi ara. Resmi başvuru kanalları kurallar sayfasında.',
    links: [
      { href: '/sikayet', label: 'Şikayet et' },
      { href: '/kurallar', label: 'Kurallar ve destek' },
    ],
  },
  {
    words: ['iletişim', 'ulaş', 'telefon', 'mail', 'e-posta', 'linkedin', 'instagram', 'sosyal medya', 'yazmak', 'konuşmak', 'insan'],
    text: 'Bize doğrudan ulaşabilirsin:',
    links: [{ href: '/iletisim', label: 'İletişim sayfası' }],
    contact: true,
  },
  {
    words: ['veri', 'liste', 'envanter', 'açık kaynak', 'stk listesi', 'dernek listesi', 'csv'],
    text: 'Türkiye’deki dernek, vakıf ve toplulukların açık envanterini MIT lisansıyla paylaşıyoruz.',
    links: [{ href: '/acik-veri', label: 'Açık veri' }],
  },
];

const norm = (s: string) =>
  s
    .toLocaleLowerCase('tr-TR')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9ıçğöşü\s]/g, ' ');

function answer(question: string): Msg {
  const q = norm(question);
  const tokens = q.split(/\s+/).filter((t) => t.length > 2);
  const score = (hay: string) => tokens.reduce((n, t) => n + (hay.includes(t) ? 1 : 0), 0);

  let best: { s: number; msg: Msg } | null = null;
  for (const intent of INTENTS) {
    const s = intent.words.reduce((n, w) => n + (q.includes(norm(w).trim()) ? 2 : 0), 0);
    if (s > 0 && (!best || s > best.s)) best = { s, msg: { from: 'bot', text: intent.text, links: intent.links, contact: intent.contact } };
  }
  for (const item of FAQ) {
    const s = score(norm(`${item.q} ${(item.keywords ?? []).join(' ')}`)) * 2 + score(norm(item.a));
    if (s > 0 && (!best || s > best.s)) best = { s, msg: { from: 'bot', text: item.a, faq: item } };
  }
  if (best) return best.msg;
  return {
    from: 'bot',
    text: 'Bunu tam anlayamadım. Sık sorulan sorulara göz atabilir ya da bize doğrudan yazabilirsin.',
    links: [
      { href: '/sss', label: 'Sık sorulan sorular' },
      { href: '/iletisim', label: 'İletişim' },
    ],
    contact: true,
  };
}

const GREETING: Msg = {
  from: 'bot',
  text: `Merhaba! Ben Topluluk Kur yardım asistanıyım. ${NONPROFIT_NOTE} Topluluk kurma, katılma, girişimin için müşteri topluluğu ya da güvenlik konusunda sorabilirsin.`,
};

/** Floating, rule-based help assistant (bottom-right). No external AI calls; nothing leaves the browser. */
export function HelpChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([GREETING]);
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelId = useId();

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const ask = (question: string) => {
    const clean = question.trim().slice(0, 300);
    if (!clean) return;
    setMessages((m) => [...m, { from: 'user', text: clean }, answer(clean)]);
    setText('');
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(text);
  };

  return (
    <div className="fixed bottom-[calc(76px+env(safe-area-inset-bottom))] right-4 z-50 md:bottom-6">
      {open ? (
        <section
          id={panelId}
          aria-label="Yardım asistanı"
          className="mb-3 flex h-[min(560px,70vh)] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl"
        >
          <header className="flex items-center justify-between bg-brand-600 px-4 py-3 text-white">
            <div>
              <p className="font-semibold">Yardım asistanı</p>
              <p className="text-xs text-white/80">SSS ve iletişim · kâr amacı gütmeyen oluşum</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Asistanı kapat" className="rounded-lg p-1 hover:bg-white/15">
              <Icon name="close" className="size-5" />
            </button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-canvas p-4" aria-live="polite">
            {messages.map((m, i) =>
              m.from === 'user' ? (
                <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-brand-600 px-3 py-2 text-sm text-white">
                  {m.text}
                </p>
              ) : (
                <div key={i} className="max-w-[90%] rounded-2xl rounded-bl-sm border border-line bg-white px-3 py-2 text-sm">
                  {m.faq ? <p className="mb-1 font-semibold">{m.faq.q}</p> : null}
                  <p>{m.text}</p>
                  {m.contact ? (
                    <ul className="mt-2 space-y-1 text-sm">
                      <li>
                        ✉️{' '}
                        <a className="font-semibold text-brand-700 underline" href={`mailto:${CONTACT_EMAIL}`}>
                          {CONTACT_EMAIL}
                        </a>
                      </li>
                      <li>
                        📞{' '}
                        <a className="font-semibold text-brand-700 underline" href={PHONE_TEL}>
                          {PHONE_DISPLAY}
                        </a>
                      </li>
                      <li>
                        📸{' '}
                        <a className="font-semibold text-brand-700 underline" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
                          @toplulukkur
                        </a>
                      </li>
                      <li>
                        👍{' '}
                        <a className="font-semibold text-brand-700 underline" href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer">
                          Facebook
                        </a>
                      </li>
                      <li>
                        💼{' '}
                        <a className="font-semibold text-brand-700 underline" href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
                          LinkedIn (kurucu)
                        </a>
                      </li>
                      <li>
                        🏢{' '}
                        <a className="font-semibold text-brand-700 underline" href={LINKEDIN_PAGE_URL} target="_blank" rel="noopener noreferrer">
                          LinkedIn sayfası
                        </a>
                      </li>
                    </ul>
                  ) : null}
                  {m.faq || m.links ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.faq ? (
                        <Link href={`/sss#${m.faq.id}`} onClick={() => setOpen(false)} className="rounded-full border border-line px-2.5 py-1 text-xs font-semibold hover:border-brand-500">
                          SSS’de aç
                        </Link>
                      ) : null}
                      {m.links?.map((l) => (
                        <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-full border border-line px-2.5 py-1 text-xs font-semibold hover:border-brand-500">
                          {l.label}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              ),
            )}
            {messages.length === 1 ? (
              <div className="flex flex-wrap gap-1.5">
                {QUICK.map((qk) => (
                  <button key={qk.label} type="button" onClick={() => ask(qk.q)} className="rounded-full border border-brand-100 bg-white px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-50">
                    {qk.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <form onSubmit={onSubmit} className="flex gap-2 border-t border-line p-3">
            <label className="sr-only" htmlFor={`${panelId}-q`}>
              Sorunu yaz
            </label>
            <input
              id={`${panelId}-q`}
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={300}
              placeholder="Sorunu yaz…"
              autoComplete="off"
              className="flex-1 rounded-xl border border-line px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-xl bg-brand-600 px-3 py-2 text-sm font-semibold text-white">
              Sor
            </button>
          </form>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? 'Yardım asistanını kapat' : 'Yardım asistanını aç'}
        className="ml-auto grid size-14 place-items-center rounded-full bg-brand-600 text-white shadow-lg transition hover:bg-brand-700"
      >
        {open ? (
          <Icon name="close" className="size-6" />
        ) : (
          <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
            <path d="M8.5 11h.01M12 11h.01M15.5 11h.01" />
          </svg>
        )}
      </button>
    </div>
  );
}
