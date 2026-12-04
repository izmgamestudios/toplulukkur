# Topluluk Kur

**Topluluk kurmayı, kendi topluluğunu kurarak öğren.**

### ▶ Canlı demo: **https://izmgamestudios.github.io/toplulukkur/**

Kurulum gerektirmez; tarayıcıda çalışır, veriler yalnızca senin cihazında (localStorage) saklanır. Üst çubuktan rolünü **Kurucu**, **Platform admini** veya **Ziyaretçi** yaparak tüm akışları deneyebilirsin: topluluk kurma, kişi panosu, etkinlik + yoklama + haftalık seri, link ekleme → admin onayı → takipli yönlendirme, lokasyon filtreli link dizini, OpenStreetMap haritası ve konum seçme, QR katılım kodu (PNG/SVG indir, QR etiketi), KVKK onaylı katılım formu, mega menü, mobil alt menü, footer sayfaları.

> Demo statiktir (GitHub Pages, `gh-pages` branch'i). Asıl uygulama Next.js + Supabase ile sunucu tarafında çalışır; demo kaynağı [`demo/index.html`](demo/index.html). Leaflet ve qrcode-generator `demo/vendor/` altında; çalışırken üçüncü taraf CDN kullanılmaz (harita karoları hariç: OpenStreetMap).

Topluluk Kur, topluluk kurmayı öğreten bir topluluk ekosistemidir. Her katılımcı ilk gün kendi topluluğunu açar; hedef kitlesini, üyelerini, müşterilerini, danışanlarını ve ekibini tek panelden yönetir. Mezun olan kurucu mentor olur ve yeni kurucuları yetiştirir.

## Şu an neler çalışıyor (MVP — Sprint 1–3)

| Özellik | Durum |
| --- | --- |
| Magic link ile giriş (şifresiz) | ✅ |
| Topluluk açma (`/c/<slug>` adresi, ücretsiz planda 1 topluluk) | ✅ |
| Roller: owner, admin, moderator, member + RLS izolasyonu | ✅ |
| Tek `contacts` kaydı + 7 aşamalı yaşam döngüsü panosu (kanban) | ✅ |
| Herkese açık katılım sayfası + KVKK onaylı form + honeypot | ✅ |
| XP + seviye (Kıvılcım → Ocak → Oba → Kervan → Kurucu Usta), sunucu taraflı, günlük tavanlı | ✅ |
| Etkinlik, yoklama, haftalık seri (Europe/Istanbul haftaları) | ✅ |
| Dış linkler: Telegram, WhatsApp, Slack, Facebook, Skool, YouTube, web sitesi, e-posta, başvuru formu | ✅ |
| Linklerde yerel / ulusal / uluslararası kapsam + ülke + şehir; `/linkler` dizininde filtre | ✅ |
| Link onay akışı: platform admini onaylar; onaylı link düzenlenirse yeniden onaya düşer | ✅ |
| `/go/[id]` takipli yönlendirme (yalnızca onaylı linkler, günlük tıklama sayımı, open redirect yok) | ✅ |
| QR katılım linki (PNG/SVG indir), QR'dan gelenler `qr` etiketiyle; WhatsApp/Telegram/LinkedIn paylaşımı | ✅ |
| OpenStreetMap haritası (`/harita`, Leaflet) + yerel link eklerken haritada konum seçme | ✅ |
| Sade navigasyon: 3 link + "Topluluğunu kur" (masaüstü), 4 sekmeli alt menü (mobil), tek satır footer | ✅ |
| Ana sayfa: harita + Yerel / Ulusal / Uluslararası filtreli topluluk kartları (filtre haritayı da süzer) | ✅ |
| Yönetim paneli `/yonetim` (platform admini: `platform_admin_emails`, doğrulanmış e-posta ile otomatik) | ✅ |
| Hakkımızda, Emeği geçenler, SSS, İletişim, KVKK aydınlatma (taslak) sayfaları | ✅ |
| Mega menü: admin `/yonetim/menu`'den ikon ya da mini görsel URL'li öğe ekler (`nav_items`) | ✅ |
| Topluluk detay sayfası: kapak, hakkımızda, galeri (görsel URL), YouTube/Vimeo video, duyurular, etkinlikler | ✅ |
| İletişim kanalları ikonlu: web, e-posta, telefon, form, WhatsApp, Telegram, Discord, Slack, Skool, Instagram, X, LinkedIn, Facebook, YouTube, TikTok | ✅ |
| Roller: platform admini / topluluk kurucusu (owner) / üye — role göre panel; "Hesabımla üye ol" ve ayrıl | ✅ |
| Dashboard kabuğu: gruplu sidebar, Ctrl+K menü araması, Siteye dön, Çıkış, KPI satırı, CSV/JSON dışa aktarma | ✅ |
| Turuncu **Onaylı** rozet (yalnızca platform admini verir, trigger ile kilitli), resmi kurum kaydı ekleme | ✅ |
| Katılımcı ölçeği 2–1024, ölçeğe göre feragatname şablonu + açık rıza metni; katılımda zorunlu onay | ✅ |
| `/kurallar` (aracı platform beyanı, yasaklar, resmi destek kanalları) + `/sikayet` formu + `/yonetim/sikayetler` | ✅ |
| Topluluk onayı: üyelerin açtığı topluluk admin onayına kadar gizli, ziyaretçiye bulanık "Pek yakında" önizlemesi | ✅ |
| Bildirimler (zil): yeni başvuru, yeni üye, onay/ret, link onayı, etkinlik, şikayet; rol bazlı | ✅ |
| Header profil menüsü (Panel, Yönetim, Bildirimler, Hesap ayarları, Çıkış) | ✅ |
| Topluluk konumu → haritada tüm topluluklar; "Topluluğa katıl"da resmi toplulukların kanalları ikonlu | ✅ |
| Açık STK envanteri (`acik-veri/`, MIT): 78 kuruluş + 11 topluluk, Wikidata (CC0) zenginleştirme, `/acik-veri` | ✅ |
| Topluluk sayfasında yöneticiye sol alt "Düzenle / Yeni ekle" menüsü; sağ altta SSS/iletişim asistanı | ✅ |
| `/girisimler`: ürün/hizmet satan girişimler için müşteri topluluğu vizyonu | ✅ |
| Türkçe e-posta şablonları (`public/email/*.html`, `npm run email:build`), cihazdan bağımsız `/auth/confirm` | ✅ |
| Rozetler, kohort lig tablosu, mentor eşleştirme | ⏳ Sprint 4 |
| Planlar, iyzico tahsilat, komisyon | ⏳ Sprint 5 |

Ayrıntılı yol haritası: [`docs/ROADMAP.md`](docs/ROADMAP.md)

## Tech stack

- **Next.js 16.5** (App Router, Cache Components, Partial Prefetching, `proxy.ts`) + TypeScript + Tailwind CSS v4
- **Supabase**: Postgres, Auth (magic link, PKCE), Row Level Security, RPC
- **Zod** for server-side validation of every Server Action
- Target deploy: Cloudflare / any Node host

> Next.js 16 note: with Cache Components, every component that reads cookies or params is rendered inside `<Suspense>`. Read `node_modules/next/dist/docs/` before changing routing or caching (see `AGENTS.md`).

## Setup

```bash
npm install
cp .env.example .env.local   # fill in Supabase URL + key
```

1. Create a Supabase project.
2. Apply the migration: `supabase db push` (Supabase CLI) or paste `supabase/migrations/20261203000000_core.sql` into the SQL editor.
3. Supabase → Auth → URL Configuration: add `http://localhost:3000/auth/callback` (and your production URL) to **Redirect URLs**.
4. Optional: create the root community with slug `topluluk-kur` (via SQL as its owner). New founder communities are linked to it through `parent_id`.
5. Make yourself a platform admin (link approvals at `/yonetim/linkler`):
   ```sql
   insert into public.platform_admins (user_id) values ('<your auth.users.id>');
   ```

```bash
npm run dev        # http://localhost:3000
npm run typecheck  # route types + tsc
npm run lint
npm run test:db    # migration + RLS tests on in-memory Postgres (PGlite)
npm run build
```

## Architecture

```
src/
  proxy.ts                  # session refresh + optimistic /panel guard (Next 16 "middleware")
  lib/
    auth.ts                 # Data Access Layer: getCurrentUser / requireUser (getClaims)
    domain.ts               # stages, roles, levels, slugify, safe redirects, zod schemas
    env.ts                  # lazily validated public env
    database.types.ts       # Supabase types (regenerate with supabase gen types)
    supabase/server.ts      # per-request server client
    supabase/proxy.ts       # updateSession for proxy.ts
  app/
    page.tsx                # landing (static)
    giris/                  # magic-link login
    auth/callback/route.ts  # PKCE code exchange
    panel/                  # founder dashboard + create community
    panel/[slug]/           # lifecycle board, add contact, stage moves, XP/level
    panel/[slug]/etkinlikler/ # events, attendance, weekly streak
    panel/[slug]/linkler/   # submit external links for approval, click counts
    c/[slug]/               # public community page: approved links, upcoming events, join form
    linkler/                # public link directory (scope / country / city / platform filters)
    yonetim/linkler/        # platform admin review queue
    go/[id]/route.ts        # tracked outbound redirect (approved links only)
demo/index.html             # static GitHub Pages demo (browser-only, localStorage)
supabase/
  migrations/               # schema, RLS, RPCs, XP triggers
  tests/rls.test.mjs        # 62 security/behaviour checks
```

### Maps

Maps use Leaflet with public OpenStreetMap tiles by default. That is fine for an MVP, but the
[OSM Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/) requires attribution and a valid
Referer and forbids heavy traffic. For production set `NEXT_PUBLIC_MAP_TILE_URL` (and
`NEXT_PUBLIC_MAP_ATTRIBUTION`) to a tile provider or a self-hosted tile server.

### Security model (OWASP-oriented)

- **Tenant isolation in the database**: every table has RLS; `has_community_role()` is the single role check.
- **No client-side writes to sensitive paths**: communities are created only via `create_community()`; XP is written only by `award_xp()` (not executable by clients), with a rolling 24h cap per action.
- **Personal data (KVKK)**: contacts are readable only by owner/admin/moderator; public sign-ups require explicit consent (`consent_at`) and go through `submit_join_request()`, which never reveals whether an email already exists.
- **Every Server Action re-validates** the session and input (zod); errors from Supabase are logged, never echoed.
- **Open-redirect protection** on `next` parameters (`safeNextPath`) and on outbound links: `/go/[id]` only resolves approved links via `resolve_link()`.
- **External links**: per-platform host allowlist enforced in Postgres (`link_url_valid`) and mirrored in TS (`normalizeLinkUrl`) — https only, no credentials in URLs, no look-alike hosts (`t.me.evil.com`). Community staff cannot self-approve; any content edit sends an approved link back to review.
- Planned: Cloudflare Turnstile on the public join form, rate limiting at the edge.

## Lisans

© IZM Game Studios. Tüm hakları saklıdır (lisans kararı verilene kadar).

İstisna: [`acik-veri/`](acik-veri/) klasörü (STK envanteri ve betikleri) [MIT lisanslıdır](acik-veri/LICENSE). Topluluk Kur kâr amacı gütmeyen bir oluşumdur.
