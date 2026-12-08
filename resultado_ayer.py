"""Resultado de la SEMANA 30/11-06/12 (Premium): imagen + texto solo para HOY, enviados al canal de trabajo. Sin automatizacion."""
import html, os, time
import ganados_free as g
sd=g.sd
G, T = 43, 63
PG, PP = 198, 72
PPCT = round(PG/(PG+PP)*100)
F = T - G
PCT = round(G/T*100)
chips=[]
for i in range(T):
    if i < G: chips.append('<div class="c w"><svg viewBox="0 0 24 24" width="24" height="24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#06150D" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>')
    else: chips.append('<div class="c l"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="#7B8794" stroke-width="3" stroke-linecap="round"/></svg></div>')
rows = ''.join('<div class=row>'+''.join(chips[i:i+21])+'</div>' for i in range(0,T,21))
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
.grid{display:flex;flex-direction:column;gap:8px;align-items:center}
.row{display:flex;gap:7px}
.c{width:42px;height:42px;border-radius:11px;display:flex;align-items:center;justify-content:center}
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
<div class=k>Resultados de la semana · Premium</div>
<div class=hero><div class=n>{{G}}<small>/{{T}}</small></div><div class=t>Tickets ganados</div><div class=pill>{{PCT}} % de acierto</div></div>
<div class=grid>{{ROWS}}</div>
<div class=sub>Semana del 30/11 al 06/12<br>+ <b>{{PG}}</b> picks ganados en la app · <b>{{PPCT}} %</b> de acierto</div>
<div class=cta><div class=h>Promo del mes · 1 mes $15 <s style="opacity:.55;font-weight:700">$30</s></div><div class=u>libratipster.online/premium</div></div>
<div class=foot>Apuesta con responsabilidad · +18</div>
</div></body></html>"""
page = (HTML.replace("{{LION}}",sd.b64("lion.png")).replace("{{WORD}}",sd.b64("word.png"))
        .replace("{{G}}",str(G)).replace("{{T}}",str(T)).replace("{{F}}",str(F)).replace("{{PCT}}",str(PCT)).replace("{{ROWS}}",rows).replace("{{PG}}",str(PG)).replace("{{PPCT}}",str(PPCT)))
out = os.path.join(sd.HERE, "libra_resultado_semana.png")
g.render_cuadrada(page, out)
LINK = g.LINK_PREMIUM
cap = (
    f"<b><i>🔥 LA SEMANA EN EL PREMIUM: {G} TICKETS GANADOS DE {T} 🔥</i></b>\n\n"
    f"<i>Del lunes 30/11 al domingo 06/12 el Premium cerró con <b>{G} tickets ganados de {T} inversiones</b>: un <b>{PCT} % de acierto</b>. Y en la app, <b>{PG} picks ganados</b> con un {PPCT} % de acierto.</i>\n\n"
    f"<i>Fueron tickets reales, apuestas ya hechas y analizadas una por una antes de que rodara el balón, y los miembros del Premium las tuvieron todas.</i>\n\n"
    f"🎯 <b><i>Promo del mes:</i></b> <i>1 mes por $15 en vez de $30 (50 % de descuento) para quedarte con los mejores partidos de cada día: tickets, picks de la app, análisis y resultados. ¿Prefieres probar primero? 1 día por solo $5.</i>\n\n"
    f'👉 <b><i><a href="{LINK}">Entra al Premium aquí y aprovecha las promociones</a></i></b>\n\n'
    f"⚠️ <b><i>Apuesta con responsabilidad (+18)</i></b>")
print("Imagen:", out, "| texto:", len(html.unescape(cap)), "caracteres")
with open(out, "rb") as f:
    img = f.read()
# SOLO al canal de trabajo "LibraBot - Claude - Picks" (para que Alejandro lo reenvie el mismo); nunca al Free ni al Premium
r = g.tg_call("sendPhoto", {"chat_id": g.PRUEBA_CHAT, "caption": cap, "parse_mode": "HTML"}, {"photo": ("libra.png", "image/png", img)})
print("Telegram (canal de trabajo):", "OK" if r.get("ok") else f"FALLO {r.get('error')}")
if not r.get("ok"):
    raise SystemExit(1)
