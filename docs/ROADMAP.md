# Topluluk Kur — Yol haritası

North Star: **Yaşayan Topluluk Sayısı** — son 4 haftanın her birinde en az 1 etkinliği olan ve en az 10 aktif üyesi bulunan topluluklar.

| Sprint | Süre | Hedef | Kabul kriteri | Durum |
| --- | --- | --- | --- | --- |
| S0 – Concierge pilot | 2 hafta | Landing + form + WhatsApp ile ilk kohort (kodsuz) | 10+ başvuru, en az 5 ödeme taahhüdü | ⏳ |
| S1 – Temel | 2 hafta | Auth, `communities`, `community_members`, roller, RLS, public sayfa | Başka topluluğun verisini görememe testi geçer | ✅ |
| S2 – Kişiler | 2 hafta | `contacts`, aşama panosu, katılım formu + KVKK onayı | Form → kontak → aşama taşıma uçtan uca çalışır | ✅ (CSV import hariç) |
| S3 – Ritim | 2 hafta | Etkinlik, yoklama, haftalık seri, danışan seans kaydı | Pilot kurucuların %70'i haftalık etkinliği sistemden girer | 🟡 Danışan seansları hariç |
| S4 – Oyun | 2 hafta | Rozetler, kohort lig tablosu, mentor eşleştirme | XP yalnızca sunucudan yazılır; tavan kuralı test edilir | 🟡 XP çekirdeği hazır |
| S5 – Gelir | 2 hafta | Planlar, plan limitleri, iyzico, komisyon kaydı | İlk ücretli abonelik sistemden alınır | ⏳ |

## Eklenenler (Aralık 2026)

- [x] Admin onaylı dış linkler (Telegram, WhatsApp, Slack, Facebook, Skool, YouTube, web, e-posta, form), yerel/ulusal/uluslararası kapsam, `/linkler` dizini, `/go/[id]` takipli yönlendirme
- [x] Etkinlik + yoklama + haftalık seri
- [x] GitHub Pages canlı demo: https://izmgamestudios.github.io/toplulukkur/
- [x] Mega menü yönetimi (ikon / mini görsel), topluluk detay sayfası (galeri, video, yazı), kurucu İçerik ve Profil sekmeleri
- [x] Rol bazlı paneller + admin dashboard kabuğu (sidebar, Ctrl+K, KPI, CSV/JSON export)
- [x] Güven ve güvenlik: onaylı rozet, resmi kurum kaydı, feragatname/açık rıza, şikayet akışı, `/kurallar`

## Sıradaki işler

- [ ] Şikayet geldiğinde admin'e e-posta bildirimi (SMTP kurulunca)
- [ ] Görsel yükleme (Supabase Storage) — şu an yalnızca https URL
- [ ] XLSX dışa aktarma (şu an CSV/JSON)

- [ ] CSV import (`contacts`, `source = 'import'`)
- [ ] Kişi detay sayfası: notlar, etiketler, danışan seansları
- [ ] Üye davet linki (`community_members` için davet tokenı)
- [ ] Danışan seans kaydı ve notlar
- [ ] Link düzenleme ekranı (şu an sil + yeniden ekle)
- [ ] Link tıklama grafiği (günlük `link_clicks_daily`)
- [ ] Cloudflare Turnstile ile katılım formu koruması
- [ ] Aydınlatma metni sayfası (KVKK Uyum Kiti şablonundan)

## Bilinçli olarak MVP dışında

- Yerleşik chat / forum → WhatsApp, Telegram veya Discord linki
- Video LMS → canlı oturum + kayıt linki
- Mobil uygulama → mobile-first responsive web
- AI özellikleri → ilk 100 aktif kurucudan sonra
