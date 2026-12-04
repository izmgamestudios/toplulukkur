// src/app/panel/[slug]/icerik/post-form.tsx
'use client';

import { useActionState, useState } from 'react';
import { FormMessage } from '@/components/form-message';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState } from '@/lib/domain';
import { isHttpsUrl, toEmbedUrl } from '@/lib/media';
import { createPost } from './actions';

const KINDS = [
  { value: 'image', label: 'Galeri görseli' },
  { value: 'video', label: 'Video' },
  { value: 'text', label: 'Yazı / duyuru' },
] as const;

export function PostForm({ slug }: { slug: string }) {
  const [state, formAction] = useActionState(createPost.bind(null, slug), initialFormState);
  const [kind, setKind] = useState<(typeof KINDS)[number]['value']>('image');
  const [url, setUrl] = useState('');
  const input = 'w-full rounded-xl border border-line bg-white px-3 py-2 text-sm';
  const embed = kind === 'video' ? toEmbedUrl(url) : null;

  return (
    <form action={formAction} className="space-y-3">
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">İçerik türü</legend>
        {KINDS.map((k) => (
          <label key={k.value} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${kind === k.value ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}>
            <input type="radio" name="kind" value={k.value} checked={kind === k.value} onChange={() => setKind(k.value)} className="sr-only" />
            {k.label}
          </label>
        ))}
      </fieldset>
      <input name="title" maxLength={120} placeholder="Başlık (isteğe bağlı)" aria-label="Başlık" className={input} />
      {kind !== 'text' ? (
        <input
          name="media_url"
          required
          value={url}
          onChange={(e) => setUrl(e.target.value.trim())}
          placeholder={kind === 'image' ? 'https://…/fotograf.jpg' : 'https://www.youtube.com/watch?v=… ya da https://vimeo.com/…'}
          aria-label={kind === 'image' ? 'Görsel URL' : 'Video URL'}
          className={input}
        />
      ) : null}
      {kind === 'image' && isHttpsUrl(url) ? (
        // eslint-disable-next-line @next/next/no-img-element -- live preview of the founder's https URL
        <img src={url} alt="Önizleme" referrerPolicy="no-referrer" className="max-h-48 rounded-xl border border-line object-cover" />
      ) : null}
      {embed ? (
        <iframe src={embed} title="Video önizleme" className="aspect-video w-full rounded-xl border border-line" sandbox="allow-scripts allow-same-origin allow-presentation" allow="encrypted-media; picture-in-picture" loading="lazy" />
      ) : null}
      <textarea
        name="body"
        required={kind === 'text'}
        maxLength={5000}
        rows={kind === 'text' ? 5 : 2}
        placeholder={kind === 'text' ? 'Duyurun, hikâyen ya da rehberin…' : 'Açıklama (isteğe bağlı)'}
        aria-label="Metin"
        className={input}
      />
      <div className="sm:w-48">
        <SubmitButton pendingLabel="Paylaşılıyor…">Paylaş</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
