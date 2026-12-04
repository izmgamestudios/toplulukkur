// src/app/yonetim/menu/nav-item-form.tsx
'use client';

import { useActionState, useState } from 'react';
import { FormMessage } from '@/components/form-message';
import { Icon } from '@/components/nav/icon';
import { SubmitButton } from '@/components/submit-button';
import { initialFormState } from '@/lib/domain';
import { MENU_ICONS, type IconName } from '@/lib/navigation';
import { createNavItem } from './actions';

const ICON_LABELS: Record<(typeof MENU_ICONS)[number], string> = {
  compass: 'Pusula', map: 'Harita', chart: 'Grafik', grid: 'Izgara', users: 'Kişiler', calendar: 'Takvim', link: 'Link',
  qr: 'QR', book: 'Kitap', star: 'Yıldız', globe: 'Dünya', pin: 'Konum', heart: 'Kalp', home: 'Ev',
};

/** Adds a mega menu item; the image URL (mini görsel) wins over the icon when both are set. */
export function NavItemForm() {
  const [state, formAction] = useActionState(createNavItem, initialFormState);
  const [icon, setIcon] = useState<IconName>('compass');
  const [image, setImage] = useState('');
  const input = 'w-full rounded-xl border border-line bg-white px-3 py-2 text-sm';
  const validImage = /^https:\/\/\S+$/i.test(image);

  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm">
        Grup <input name="group_label" required minLength={2} maxLength={40} defaultValue="Keşfet" className={`${input} mt-1`} />
      </label>
      <label className="text-sm">
        Başlık <input name="title" required minLength={2} maxLength={60} className={`${input} mt-1`} />
      </label>
      <label className="text-sm sm:col-span-2">
        Kısa açıklama <input name="description" maxLength={120} className={`${input} mt-1`} />
      </label>
      <label className="text-sm">
        Bağlantı <input name="href" required placeholder="/harita ya da https://…" className={`${input} mt-1`} />
      </label>
      <label className="text-sm">
        Sıra <input name="sort_order" type="number" min={0} max={999} defaultValue={50} className={`${input} mt-1`} />
      </label>
      <label className="text-sm">
        İkon
        <span className="mt-1 flex items-center gap-2">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <Icon name={icon} />
          </span>
          <select name="icon" value={icon} onChange={(e) => setIcon(e.target.value as IconName)} className={input}>
            {MENU_ICONS.map((name) => (
              <option key={name} value={name}>
                {ICON_LABELS[name]}
              </option>
            ))}
          </select>
        </span>
      </label>
      <label className="text-sm">
        Mini görsel URL (isteğe bağlı)
        <span className="mt-1 flex items-center gap-2">
          {validImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- live preview of an admin-entered https URL
            <img src={image} alt="" referrerPolicy="no-referrer" className="size-10 shrink-0 rounded-xl object-cover" />
          ) : null}
          <input name="image_url" value={image} onChange={(e) => setImage(e.target.value)} placeholder="https://…/kapak.jpg" className={input} />
        </span>
      </label>
      <div className="sm:col-span-2 sm:w-48">
        <SubmitButton pendingLabel="Ekleniyor…">Menüye ekle</SubmitButton>
      </div>
      <div className="sm:col-span-2">
        <FormMessage state={state} />
      </div>
    </form>
  );
}
