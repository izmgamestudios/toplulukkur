# Açık STK Envanteri (Türkiye)

Türkiye'deki dernek, vakıf, platform ve gönüllü toplulukların **açık, makine tarafından okunabilir** listesi.
[Topluluk Kur](https://toplulukkur.ortakofis.org) tarafından, kâr amacı gütmeden hazırlanır ve MIT lisansıyla paylaşılır.

> Topluluk Kur kâr amacı gütmeyen bir oluşumdur. Bu liste bir aracı/rehber niteliğindedir; listelenen kuruluşların
> faaliyetlerinden sorumlu değildir ve hiçbir kuruluş adına bağış ya da ödeme toplamaz.

## Dosyalar

| Dosya | İçerik | Kaynak | Lisans |
| --- | --- | --- | --- |
| [`data/stk-envanteri.csv`](data/stk-envanteri.csv) · [`.json`](data/stk-envanteri.json) | 78 kuruluşluk tematik envanter + 11 gönüllü topluluk (8 tema) | Topluluk Kur STK Raporu, Aralık 2026 | MIT |
| [`data/wikidata-tr-stk.csv`](data/wikidata-tr-stk.csv) · [`.json`](data/wikidata-tr-stk.json) | Wikidata'da kayıtlı, resmi web sitesi olan Türkiye merkezli dernek/vakıf/STK'lar | [Wikidata](https://www.wikidata.org) | CC0 (kamu malı) |
| [`data/wikidata-eslesmeler.json`](data/wikidata-eslesmeler.json) | Envanterdeki kuruluşların Wikidata eşleşmeleri (web sitesi, şehir) | Wikidata | CC0 |

Wikidata dosyaları GitHub Actions ile otomatik yenilenir ([`acik-veri.yml`](../.github/workflows/acik-veri.yml)).

> Bu klasör ([`acik-veri/`](.)) kendi [MIT lisansına](LICENSE) sahiptir; Topluluk Kur uygulamasının geri kalan kodundan bağımsızdır.

## Alanlar (`stk-envanteri`)

| Alan | Açıklama |
| --- | --- |
| `id` | Kalıcı kimlik (ad'dan üretilmiş slug) |
| `ad` | Kuruluş adı |
| `tur` | `dernek`, `vakif`, `federasyon`, `platform`, `topluluk`, `diger` |
| `hukuki_yapi`, `statu` | Hukuki yapı ve statüler (KYD, İAYT, vergi muafiyeti vb.) |
| `tema_kodu`, `tema` | Rapordaki tematik alan (3.1–3.8, 4.1) |
| `sehir`, `web_sitesi`, `wikidata` | Wikidata eşleşmesinden (varsa) |
| `ozet` | Faaliyet özeti (rapor tarihindeki bilgi) |

## Doğrulama uyarısı

Bilgiler rapor tarihindeki kamuya açık kaynaklara dayanır ve değişebilir. Bir kuruluşla ilişki kurmadan önce
Dernekler Bilgi Sistemi (DERBİS), Vakıflar Genel Müdürlüğü ve kuruluşun resmi kanallarından doğrulayın.
Hata veya eksik gördüyseniz bir *issue* açın ya da *pull request* gönderin.

## Yerelde üretme

```bash
cd acik-veri
node scripts/build.mjs        # envanteri derler (çevrimdışı)
node scripts/wikidata.mjs     # Wikidata eşleştirme + geniş liste (internet gerekir)
```

## İletişim

- E-posta: izmgamestudios@gmail.com
- LinkedIn: https://www.linkedin.com/in/huseyin-bayer-izmgamestudios/
- Telefon: 0541 770 92 05

## Lisans

Kod ve `stk-envanteri` verisi: [MIT](LICENSE). Wikidata kaynaklı dosyalar: CC0 1.0.
