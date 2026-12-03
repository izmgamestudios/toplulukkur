# Topluluk Kur

**Topluluk kurmayı, kendi topluluğunu kurarak öğren.**

Topluluk Kur, topluluk kurmayı öğreten bir topluluk ekosistemidir. Her katılımcı ilk gün kendi topluluğunu açar; hedef kitlesini, üyelerini, müşterilerini, danışanlarını ve ekibini tek panelden yönetir. Mezun olan kurucu mentor olur ve yeni kurucuları yetiştirir.

## Şu an neler çalışıyor (MVP — Sprint 1 + 2)

| Özellik | Durum |
| --- | --- |
| Magic link ile giriş (şifresiz) | ✅ |
| Topluluk açma (`/c/<slug>` adresi, ücretsiz planda 1 topluluk) | ✅ |
| Roller: owner, admin, moderator, member + RLS izolasyonu | ✅ |
| Tek `contacts` kaydı + 7 aşamalı yaşam döngüsü panosu (kanban) | ✅ |
| Herkese açık katılım sayfası + KVKK onaylı form + honeypot | ✅ |
| XP + seviye (Kıvılcım → Ocak → Oba → Kervan → Kurucu Usta), sunucu taraflı, günlük tavanlı | ✅ |
| Etkinlik, yoklama, haftalık seri | ⏳ Sprint 3 |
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
    c/[slug]/               # public community page + join form
supabase/
  migrations/               # schema, RLS, RPCs, XP triggers
  tests/rls.test.mjs        # 24 security/behaviour checks
```

### Security model (OWASP-oriented)

- **Tenant isolation in the database**: every table has RLS; `has_community_role()` is the single role check.
- **No client-side writes to sensitive paths**: communities are created only via `create_community()`; XP is written only by `award_xp()` (not executable by clients), with a rolling 24h cap per action.
- **Personal data (KVKK)**: contacts are readable only by owner/admin/moderator; public sign-ups require explicit consent (`consent_at`) and go through `submit_join_request()`, which never reveals whether an email already exists.
- **Every Server Action re-validates** the session and input (zod); errors from Supabase are logged, never echoed.
- **Open-redirect protection** on `next` parameters (`safeNextPath`).
- Planned: Cloudflare Turnstile on the public join form, rate limiting at the edge.

## Lisans

© IZM Game Studios. Tüm hakları saklıdır (lisans kararı verilene kadar).
