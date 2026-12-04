// src/components/nav/mega-menu-data.tsx
import { hasSupabaseEnv } from '@/lib/env';
import { DEFAULT_NAV_ITEMS, MENU_ICONS, type MenuIcon, type NavItem } from '@/lib/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { MegaMenu } from './mega-menu';

/** Loads admin-managed menu items; falls back to the defaults when the DB is not connected or empty. */
export async function MegaMenuData() {
  if (!hasSupabaseEnv()) return <MegaMenu items={DEFAULT_NAV_ITEMS} />;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('nav_items')
    .select('id, group_label, title, description, href, icon, image_url')
    .eq('is_active', true)
    .order('group_label')
    .order('sort_order')
    .limit(40);

  if (error || !data || data.length === 0) return <MegaMenu items={DEFAULT_NAV_ITEMS} />;

  const items: NavItem[] = data.map((row) => ({
    ...row,
    icon: MENU_ICONS.includes(row.icon as MenuIcon) ? (row.icon as MenuIcon) : null,
  }));
  return <MegaMenu items={items} />;
}
