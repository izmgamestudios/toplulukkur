// src/lib/ads.ts
import type { AdLabel, AdSlotId } from '@/lib/database.types';

/** Slot ids are fixed in the DB check constraint; labels are what the admin sees. */
export const AD_SLOTS: { id: AdSlotId; label: string; where: string }[] = [
  { id: 'header', label: 'Header (Üst Banner)', where: 'Her sayfada üst menünün altında' },
  { id: 'sidebar', label: 'Sidebar', where: 'Topluluk detay sayfasında, içeriğin altındaki dar kart' },
  { id: 'feed', label: 'Feed İçi (Ana Sayfa)', where: 'Ana sayfada şeritlerin arasında' },
  { id: 'list_top', label: 'Liste Üstü', where: 'Topluluğa katıl listesinin üstünde' },
  { id: 'list_bottom', label: 'Liste Altı', where: 'Topluluğa katıl listesinin altında' },
  { id: 'content_top', label: 'İçerik Üstü', where: 'Topluluk detay sayfasının başında' },
  { id: 'content_bottom', label: 'İçerik Altı', where: 'Topluluk detay sayfasının sonunda' },
  { id: 'footer', label: 'Footer', where: 'Her sayfada alt bilginin üstünde' },
  { id: 'popup', label: 'Popup', where: 'Ziyaretçiye oturumda bir kez açılır' },
];

export const AD_LABELS: Record<AdLabel, string> = { sponsor: 'Sponsor', destekci: 'Destekçi' };
