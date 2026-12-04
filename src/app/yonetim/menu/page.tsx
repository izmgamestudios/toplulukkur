// src/app/yonetim/menu/page.tsx
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/dashboard/shell';
import { Icon } from '@/components/nav/icon';
import { MENU_ICONS, type IconName } from '@/lib/navigation';
import { requireAdmin } from '../admin-context';
import { updateNavItem } from './actions';
import { NavItemForm } from './nav-item-form';

export const metadata: Metadata = { title: 'Mega menü · Yönetim', robots: { index: false } };

export default function AdminMenuPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
      <MenuAdmin />
    </Suspense>
  );
}

async function MenuAdmin() {
  const { supabase } = await requireAdmin('/yonetim/menu');
  const { data, error } = await supabase.from('nav_items').select('*').order('group_label').order('sort_order');
  if (error) console.error('[MenuAdmin]', error.code, error.message);
  const items = data ?? [];

  return (
    <>
      <PageHeader title="Mega menü" subtitle="Üst menüdeki kartlar. Her öğe bir ikon ya da mini görsel URL ile gösterilir." />
      <section aria-labelledby="new-item" className="mb-6 rounded-2xl border border-line bg-white p-5">
        <h2 id="new-item" className="mb-3 font-semibold">
          Yeni menü öğesi
        </h2>
        <NavItemForm />
      </section>

      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-line bg-canvas text-xs text-muted">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Öğe</th>
              <th scope="col" className="px-4 py-3 font-medium">Grup</th>
              <th scope="col" className="px-4 py-3 font-medium">Bağlantı</th>
              <th scope="col" className="px-4 py-3 font-medium">Sıra</th>
              <th scope="col" className="px-4 py-3 font-medium">Durum</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted">
                  Menü boş; site varsayılan menüyü gösteriyor.
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const icon = (MENU_ICONS as readonly string[]).includes(item.icon ?? '') ? (item.icon as IconName) : 'compass';
                return (
                  <tr key={item.id} className={`border-b border-line last:border-0 ${item.is_active ? '' : 'opacity-60'}`}>
                    <th scope="row" className="px-4 py-3 font-normal">
                      <span className="flex items-center gap-3">
                        {item.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element -- admin-entered https thumbnail
                          <img src={item.image_url} alt="" referrerPolicy="no-referrer" className="size-9 rounded-lg object-cover" />
                        ) : (
                          <span className="grid size-9 place-items-center rounded-lg bg-brand-50 text-brand-700">
                            <Icon name={icon} className="size-[18px]" />
                          </span>
                        )}
                        <span>
                          <span className="block font-semibold">{item.title}</span>
                          <span className="block text-xs text-muted">{item.description}</span>
                        </span>
                      </span>
                    </th>
                    <td className="px-4 py-3">{item.group_label}</td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-muted">{item.href}</td>
                    <td className="px-4 py-3">
                      <form action={updateNavItem} className="flex items-center gap-1">
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="action" value="sort" />
                        <input name="sort_order" type="number" min={0} max={999} defaultValue={item.sort_order} aria-label="Sıra" className="w-16 rounded-lg border border-line px-2 py-1" />
                        <button type="submit" className="text-xs font-semibold text-brand-700 hover:underline">
                          Kaydet
                        </button>
                      </form>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-3">
                        <form action={updateNavItem}>
                          <input type="hidden" name="id" value={item.id} />
                          <input type="hidden" name="action" value="toggle" />
                          <input type="hidden" name="is_active" value={String(item.is_active)} />
                          <button type="submit" className="text-xs font-semibold text-brand-700 hover:underline">
                            {item.is_active ? 'Pasifleştir' : 'Aktifleştir'}
                          </button>
                        </form>
                        <form action={updateNavItem}>
                          <input type="hidden" name="id" value={item.id} />
                          <input type="hidden" name="action" value="delete" />
                          <button type="submit" className="text-xs font-semibold text-red-700 hover:underline">
                            Sil
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
