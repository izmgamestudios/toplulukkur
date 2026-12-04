#!/usr/bin/env python3
"""Generates GoTrue (Supabase Auth) e-mail templates in Turkish into public/email/.

GoTrue fetches these over HTTPS (MAILER_TEMPLATES_* env vars), so they are served by the app itself.
Links use {{ .SiteURL }}/auth/confirm?token_hash=... (works across browsers/devices, unlike PKCE).
"""
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "public" / "email"

BASE = """<!doctype html>
<html lang="tr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title></head>
<body style="margin:0;padding:0;background:#f7f5f2;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1c1917;">
<div style="display:none;max-height:0;overflow:hidden;">{preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f5f2;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;border:1px solid #e7e5e4;">
<tr><td style="padding:28px 32px 8px;">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
    <td style="background:#e8590c;color:#fff;font-weight:700;font-size:14px;border-radius:8px;width:32px;height:32px;text-align:center;">TK</td>
    <td style="padding-left:10px;font-weight:600;font-size:16px;">Topluluk Kur</td>
  </tr></table>
</td></tr>
<tr><td style="padding:16px 32px 8px;">
  <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;">{heading}</h1>
  {intro}
</td></tr>
<tr><td style="padding:8px 32px 8px;" align="left">
  <a href="{link}" style="display:inline-block;background:#e8590c;color:#ffffff;text-decoration:none;font-weight:600;font-size:16px;padding:14px 24px;border-radius:12px;">{cta}</a>
</td></tr>
<tr><td style="padding:8px 32px 0;">
  <p style="margin:0 0 6px;font-size:13px;color:#78716c;">Düğme çalışmazsa bu bağlantıyı tarayıcına yapıştır:</p>
  <p style="margin:0;font-size:12px;word-break:break-all;"><a href="{link}" style="color:#c2410c;">{link}</a></p>
</td></tr>
<tr><td style="padding:20px 32px 8px;">
  {details}
</td></tr>
<tr><td style="padding:8px 32px 28px;">
  <p style="margin:16px 0 0;font-size:15px;">Aramıza katıldığın için çok teşekkür ederiz. 🧡<br>Topluluk Kur ekibi</p>
</td></tr>
<tr><td style="padding:16px 32px 24px;border-top:1px solid #e7e5e4;font-size:12px;color:#78716c;line-height:1.6;">
  Bu e-posta {{{{ .Email }}}} adresine, Topluluk Kur üzerinde yapılan bir işlem nedeniyle gönderildi. İsteği sen yapmadıysan bu e-postayı yok sayabilirsin; hesabında değişiklik olmaz.<br>
  Topluluk Kur bir aracı platformdur; şifre, para ya da bağış istemeyiz.
  Sorun mu var? <a href="{{{{ .SiteURL }}}}/sikayet" style="color:#c2410c;">Bize bildir</a> · <a href="{{{{ .SiteURL }}}}/kurallar" style="color:#c2410c;">Kurallar ve destek</a>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
"""

def link(kind: str, next_path: str = "/panel") -> str:
    return "{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=" + kind + "&next=" + next_path

def p(text: str) -> str:
    return f'<p style="margin:0 0 12px;font-size:15px;line-height:1.6;">{text}</p>'

def steps(title: str, items: list[str]) -> str:
    lis = "".join(f'<li style="margin:0 0 6px;">{i}</li>' for i in items)
    return (f'<div style="background:#fff7ed;border-radius:12px;padding:16px 18px;">'
            f'<p style="margin:0 0 8px;font-weight:600;font-size:14px;">{title}</p>'
            f'<ol style="margin:0;padding-left:18px;font-size:14px;line-height:1.6;">{lis}</ol></div>')

SECURITY = ('<p style="margin:12px 0 0;font-size:13px;color:#78716c;line-height:1.6;">🔒 Bağlantı tek kullanımlıktır ve '
            'kısa süre içinde geçerliliğini yitirir. Aynı bağlantıya ikinci kez tıklarsan “süresi dolmuş” uyarısı görürsün; '
            'bu durumda girişten yeni bir bağlantı iste.</p>')

TEMPLATES = {
    "confirmation": dict(
        title="Topluluk Kur'a hoş geldin",
        preheader="E-posta adresini doğrula ve topluluğunu kurmaya başla.",
        heading="Hoş geldin! E-posta adresini doğrula",
        intro=p("Topluluk Kur’a kaydolduğun için teşekkür ederiz. Hesabını etkinleştirmek için aşağıdaki düğmeye tıklaman yeterli; şifre gerekmez.")
             + p("Topluluk Kur, topluluk kurmayı birlikte öğrendiğimiz bir ekosistem: kendi topluluğunu açabilir, katılımcılarını, ekibini ve etkinliklerini tek yerden yönetebilirsin."),
        cta="E-postamı doğrula ve giriş yap",
        link=link("email"),
        details=steps("Sonraki adımlar", [
            "Panelinden topluluğunu aç (ücretsiz plan: 1 topluluk).",
            "Profil, konum ve kurallarını doldur; ekibimiz kısa sürede inceleyip onaylar.",
            "Onaydan sonra katılım linkini ve QR kodunu paylaş, ilk üyelerini karşıla.",
        ]) + SECURITY,
    ),
    "magic_link": dict(
        title="Topluluk Kur giriş bağlantın",
        preheader="Tek tıkla güvenli giriş bağlantın burada.",
        heading="Giriş bağlantın hazır",
        intro=p("Tekrar hoş geldin! Topluluk Kur’a giriş yapmak için aşağıdaki düğmeye tıkla. Şifre yok, hatırlaman gereken bir şey yok.")
             + p("Panelinde seni bekleyen bildirimleri, başvuruları ve etkinlikleri görebilirsin."),
        cta="Topluluk Kur’a giriş yap",
        link=link("email"),
        details=SECURITY,
    ),
    "invite": dict(
        title="Topluluk Kur daveti",
        preheader="Bir topluluğa davet edildin.",
        heading="Davet edildin 🎉",
        intro=p("Seni Topluluk Kur’daki bir topluluğun ekibine davet ettiler. Daveti kabul etmek ve hesabını açmak için aşağıdaki düğmeye tıkla.")
             + p("Hesabın açılınca panelinden ekibine katılabilir, etkinlik ve katılımcıları birlikte yönetebilirsiniz."),
        cta="Daveti kabul et",
        link=link("invite"),
        details=SECURITY,
    ),
    "recovery": dict(
        title="Topluluk Kur şifre yenileme",
        preheader="Yeni şifreni belirlemek için bağlantın.",
        heading="Şifreni yenile",
        intro=p("Hesabın için şifre yenileme isteği aldık. Aşağıdaki düğmeyle yeni şifreni belirleyebilirsin. Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin; şifren değişmez."),
        cta="Yeni şifre belirle",
        link=link("recovery", "/sifre-yenile"),
        details=SECURITY,
    ),
    "email_change": dict(
        title="E-posta değişikliğini onayla",
        preheader="Yeni e-posta adresini onayla.",
        heading="Yeni e-posta adresini onayla",
        intro=p("Hesabının e-posta adresini {{ .NewEmail }} olarak değiştirmek istedin. Değişikliği tamamlamak için aşağıdaki düğmeye tıkla."),
        cta="Değişikliği onayla",
        link=link("email_change", "/panel/hesap"),
        details=SECURITY,
    ),
}

OUT.mkdir(parents=True, exist_ok=True)
for name, t in TEMPLATES.items():
    html = BASE.format(**t)
    (OUT / f"{name}.html").write_text(html, encoding="utf-8")
    print("wrote", OUT / f"{name}.html")
