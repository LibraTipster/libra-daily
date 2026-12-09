"""Anuncio del canal FREE (30/11-08/12, 15 de 24): imagen + texto para reenviar a otro canal, enviados SOLO al canal de trabajo. Sin automatizacion."""
import html, os, time
import ganados_free as g
sd=g.sd
G, T = 15, 24
F = T - G
PCT = int(G/T*100 + 0.5)
# orden cronologico real (LUN 30/11 a MAR 08/12), V=ganado X=perdido
SEQ = ''.join(['XV','VV','VVV','VV','XX','VVX','XVXX','VXVVVX'])
assert len(SEQ) == T and SEQ.count('V') == G
CHIP_W = '<div class="c w"><svg viewBox="0 0 24 24" width="46" height="46"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#06150D" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/></svg></div>'
CHIP_L = '<div class="c l"><svg viewBox="0 0 24 24" width="34" height="34"><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="#7B8794" stroke-width="3.2" stroke-linecap="round"/></svg></div>'
chips = [CHIP_W if c == "V" else CHIP_L for c in SEQ]
rows = ''.join('<div class=row>'+''.join(chips[i:i+8])+'</div>' for i in range(0,T,8))
HTML = """<!doctype html><html><head><meta charset=utf8><style>@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap");
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1080px;background:#0C0E14;font-family:'Inter','Helvetica Neue',Arial,sans-serif;color:#F2EEE3;position:relative;overflow:hidden}
.bg{position:absolute;inset:0;background:radial-gradient(600px 420px at 8% 2%,rgba(214,40,31,.18),transparent 70%),radial-gradient(760px 520px at 50% 40%,rgba(24,170,98,.20),transparent 70%),radial-gradient(700px 420px at 50% 106%,rgba(24,170,98,.30),transparent 70%),radial-gradient(640px 360px at 92% 4%,rgba(231,199,102,.16),transparent 70%)}
.stage{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:20px 0 24px}
.top{display:flex;align-items:center;gap:16px}.top img.l{width:58px}.top img.w{width:138px;border-radius:5px}
.k{font-size:25px;letter-spacing:.34em;color:#E7C766;font-weight:800;text-transform:uppercase;text-align:center}
.hero{text-align:center;line-height:.9}
.hero .n{font-size:300px;font-weight:900;letter-spacing:-.06em;background:linear-gradient(180deg,#8CF5BC,#18AA62 70%,#0E7A45);-webkit-background-clip:text;color:transparent}
.hero .n small{font-size:170px;color:#F2EEE3;-webkit-text-fill-color:#F2EEE3;opacity:.55;letter-spacing:-.04em;margin-left:6px}
.hero .t{font-size:44px;font-weight:900;letter-spacing:.16em;text-transform:uppercase;margin-top:6px}
.pill{margin-top:14px;display:inline-block;padding:12px 34px;border-radius:60px;background:linear-gradient(90deg,#B3171C,#E23A2E 55%,#E7C766);font-size:40px;font-weight:900;letter-spacing:.04em;color:#fff;text-transform:uppercase;box-shadow:0 10px 30px rgba(0,0,0,.4)}
.grid{display:flex;flex-direction:column;gap:12px;align-items:center}
.row{display:flex;gap:12px}
.c{width:78px;height:78px;border-radius:18px;display:flex;align-items:center;justify-content:center}
.c.w{background:linear-gradient(180deg,#6FF0A8,#18AA62);box-shadow:0 6px 18px rgba(24,170,98,.35)}
.c.l{background:#1A1F2B;border:2px solid #2B3342}
.sub{font-size:31px;font-weight:700;text-align:center;color:#E9DFC2;line-height:1.25}
.sub b{color:#7CF0B4;font-weight:900}
.cta{width:920px;text-align:center;padding:12px 10px 12px;border:1.5px solid rgba(80,214,150,.55);border-radius:18px;background:linear-gradient(180deg,rgba(24,170,98,.34),rgba(24,170,98,.08))}
.cta .h{font-size:38px;font-weight:900;letter-spacing:-.01em}
.cta .u{font-size:24px;letter-spacing:.14em;color:#7CF0B4;font-weight:800;text-transform:uppercase;margin-top:3px}
.foot{font-size:19px;color:#8590A0}
</style></head><body><div class=bg></div><div class=stage>
<div class=top><img class=l src="data:image/png;base64,{{LION}}"><img class=w src="data:image/png;base64,{{WORD}}"></div>
<div class=k>Canal gratis · resultados de la semana</div>
<div class=hero><div class=n>{{G}}<small>/{{T}}</small></div><div class=t>Tickets ganados</div><div class=pill>{{PCT}} % de acierto</div></div>
<div class=grid>{{ROWS}}</div>
<div class=sub>Del lunes 30/11 al martes 08/12<br>Todo publicado <b>antes de jugarse</b> · resultados a la vista</div>
<div class=cta><div class=h>Entra GRATIS · sin pagar nada</div><div class=u>Telegram · LIBRATIPSTER</div></div>
<div class=foot>Apuesta con responsabilidad · +18</div>
</div></body></html>"""
page = (HTML.replace("{{LION}}",sd.b64("lion.png")).replace("{{WORD}}",sd.b64("word.png"))
        .replace("{{G}}",str(G)).replace("{{T}}",str(T)).replace("{{F}}",str(F)).replace("{{PCT}}",str(PCT)).replace("{{ROWS}}",rows))
out = os.path.join(sd.HERE, "libra_free_anuncio_semana.png")
g.render_cuadrada(page, out)
LINK = "https://t.me/+11bMvt8Fk-szY2Nh"
cap = (
    "<b><i>🔥 15 TICKETS GANADOS EN 9 DÍAS. Y NO PAGASTE NADA 🔥</i></b>\n\n"
    "<i>Del lunes 30/11 al martes 08/12, en nuestro canal gratuito de LIBRATIPSTER cerramos <b>15 de 24 tickets ganados</b> (63 % de acierto). Todos se publicaron antes de que rodara el balón, y los resultados se muestran completos, también los que fallaron.</i>\n\n"
    "<i>No necesitas ser experto ni estar en un país en particular: entras desde cualquier parte del mundo, con solo un teléfono y Telegram. Es para quien quiere aprender y seguir buenos pronósticos para sus jugadas en el deporte.</i>\n\n"
    "<i>Cada día: una inversión del día y una recomendación del día, con stake claro y control de banca. Esto exige responsabilidad y disciplina, y nosotros te damos todo lo que necesitas, de forma gratuita.</i>\n\n"
    "👉 <b><i>Entra gratis hoy mismo</i></b>\n" + LINK + "\n\n"
    "<b><i>Apuesta con responsabilidad (+18)</i></b>")
assert len(html.unescape(cap)) <= 1024
print("Imagen:", out, "| texto:", len(html.unescape(cap)), "caracteres")
with open(out, "rb") as f:
    img = f.read()
# SOLO al canal de trabajo "LibraBot - Claude - Picks" (para que Alejandro lo reenvie el mismo); nunca al Free ni al Premium
r = g.tg_call("sendPhoto", {"chat_id": g.PRUEBA_CHAT, "caption": cap, "parse_mode": "HTML"}, {"photo": ("libra.png", "image/png", img)})
print("Telegram (canal de trabajo):", "OK" if r.get("ok") else f"FALLO {r.get('error')}")
if not r.get("ok"):
    raise SystemExit(1)
