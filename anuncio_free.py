"""Anuncio para el canal Free (publicidad en otros canales): 8 tickets ganados del lunes 30/11 al jueves 03/12.
Imagen + texto SOLO al canal de trabajo "LibraBot - Claude - Picks" para que Alejandro lo reenvie el mismo. Nunca al Free ni al Premium."""
import html, os
import ganados_free as g
sd = g.sd
PAGE = r'''<!doctype html><html><head><meta charset=utf8><style>
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap");
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1440px;background:#0C0E14;font-family:'Inter','Helvetica Neue',Arial,sans-serif;color:#F2EEE3;position:relative;overflow:hidden}
.bg{position:absolute;inset:0;background:radial-gradient(560px 400px at 8% 2%,rgba(214,40,31,.20),transparent 70%),radial-gradient(760px 480px at 50% 104%,rgba(24,170,98,.30),transparent 70%),radial-gradient(640px 420px at 96% 96%,rgba(24,170,98,.18),transparent 70%)}
.stage{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:16px 0 20px}
.top{display:flex;align-items:center;justify-content:center;gap:16px}
.top img.l{width:54px}.top img.w{width:128px;border-radius:5px}
.ticket{position:relative;width:960px;background:#F4ECD8;color:#16130B;border-radius:14px 14px 0 0;padding:20px 36px 0;box-shadow:0 26px 60px rgba(0,0,0,.55);margin-bottom:26px}
.ticket::before{content:"";position:absolute;left:0;right:0;top:0;height:8px;border-radius:14px 14px 0 0;background:linear-gradient(90deg,#B3171C,#E23A2E 45%,#E7C766)}
.ticket::after{content:"";position:absolute;left:0;right:0;top:calc(100% - 1px);height:17px;background:radial-gradient(circle at 11px 17px,transparent 9px,#F4ECD8 10px) repeat-x;background-size:22px 17px}
.th{display:flex;justify-content:space-between;font-size:17px;letter-spacing:.3em;font-weight:700;color:#B3171C;text-transform:uppercase}
.th b{color:#16130B}
.big{display:flex;align-items:baseline;gap:16px;margin-top:2px}
.big .n{font-size:84px;font-weight:900;letter-spacing:-.05em;line-height:.95;color:#16130B}
.big .t{font-size:34px;white-space:nowrap;font-weight:800;letter-spacing:.02em;text-transform:uppercase;line-height:1.1}
.big .t i{display:block;font-style:normal;font-size:17px;letter-spacing:.18em;color:#8A5A3A;font-weight:700;margin-top:4px}
.rec{margin:8px 0 4px;display:inline-block;background:#168A5B;color:#fff;font-weight:800;font-size:19px;letter-spacing:.12em;padding:5px 14px;border-radius:999px;text-transform:uppercase}
.sep{position:relative;margin:8px -36px 0;border-top:3px dashed #B9AD8A}
.sep::before,.sep::after{content:"";position:absolute;top:-15px;width:28px;height:28px;border-radius:50%;background:#0C0E14}
.sep::before{left:-14px}.sep::after{right:-14px}
.day{display:flex;justify-content:space-between;align-items:center;margin-top:6px;padding:4px 10px;background:#E6DCC0;border-radius:6px;font-size:16px;letter-spacing:.24em;font-weight:800;color:#5A4C28}
.day b{color:#168A5B;letter-spacing:.1em;font-size:17px}
.row{display:flex;align-items:center;gap:14px;padding:6px 0;border-bottom:2px dotted #BDB296}
.mid{flex:1;min-width:0}
.lg{font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:#7A7154;font-weight:800;margin-bottom:1px}
.lg em{font-style:normal;color:#168A5B;margin-right:6px;font-size:11px}
.ln{font-size:23px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.012em;line-height:1.28}
.pr{flex:none;display:flex;align-items:center;gap:14px}
.pr b{font-size:28px;font-weight:800;color:#16130B}
.stamp{font-size:19px;font-weight:900;letter-spacing:.14em;color:#168A5B;border:3px solid #168A5B;border-radius:8px;padding:3px 9px 3px 11px;transform:rotate(-6deg);opacity:.92}
.bar{margin:8px -2px 0;height:24px;background:repeating-linear-gradient(90deg,#2B1411 0 3px,transparent 3px 7px,#2B1411 7px 8px,transparent 8px 13px,#2B1411 13px 17px,transparent 17px 19px);opacity:.9;border-bottom:4px solid #B3171C}
.code{height:14px}
.cta{width:960px;text-align:center}
.cta .k{font-size:19px;letter-spacing:.32em;color:#E7C766;text-transform:uppercase;font-weight:700}
.cta .h{font-size:40px;font-weight:900;letter-spacing:-.02em;margin-top:6px;line-height:1.05}
.cta .h span{color:#7CF0B4}
.box{margin:12px auto 0;width:880px;border:1.5px solid rgba(80,214,150,.6);border-radius:18px;padding:12px 10px;background:linear-gradient(180deg,rgba(24,170,98,.34),rgba(24,170,98,.08))}
.box small{display:block;font-size:19px;letter-spacing:.2em;color:#CFE0D8;text-transform:uppercase;font-weight:700}
.box b{display:block;font-size:46px;font-weight:900;letter-spacing:-.02em;color:#F2EEE3;margin-top:2px}
.box em{display:block;font-style:normal;font-size:20px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#7CF0B4;margin-top:3px}
.foot{text-align:center;font-size:19px;color:#8590A0;margin-top:10px}
</style></head><body><div class=bg></div>
<div class=stage>
<div class=top><img class=l src="data:image/png;base64,{{LION}}"><img class=w src="data:image/png;base64,{{WORD}}"></div>
<div class=ticket>
 <div class=th><span>Canal gratis · resultados reales</span><b>LUN 30 NOV – JUE 3 DIC</b></div>
 <div class=big><div class=n>8</div><div class=t>Tickets ganados<i>LIBRATIPSTER · SIN PAGAR NADA</i></div></div>
 <div class=rec>8 de 9 tickets del canal ganados</div>
 <div class=sep></div>
<div class=day><span>LUNES 30 NOV</span><b>1 de 2 ✓</b></div>
<div class=row><div class=mid><div class=lg><em>●</em>RECOMENDACIÓN DEL DÍA</div><div class=ln>Besiktas vs Galatasaray · Ambos equipos anotan</div></div><div class=pr><b>@ 1.49</b><div class=stamp>GANÓ</div></div></div>
<div class=day><span>MARTES 1 DIC</span><b>2 de 2 ✓</b></div>
<div class=row><div class=mid><div class=lg><em>●</em>INVERSIÓN DEL DÍA</div><div class=ln>Gladbach vs Darmstadt · Ambos reciben tarjetas</div><div class=ln>Coventry vs Ipswich · Más de 1.5 goles</div></div><div class=pr><b>@ 1.64</b><div class=stamp>GANÓ</div></div></div>
<div class=row><div class=mid><div class=lg><em>●</em>RECOMENDACIÓN DEL DÍA</div><div class=ln>Inter vs Genoa · Menos de 30.5 tiros</div><div class=ln>Numancia vs Athletic · Athletic clasifica</div></div><div class=pr><b>@ 1.54</b><div class=stamp>GANÓ</div></div></div>
<div class=day><span>MIÉRCOLES 2 DIC</span><b>3 de 3 ✓</b></div>
<div class=row><div class=mid><div class=lg><em>●</em>1ERA INVERSIÓN DEL DÍA</div><div class=ln>Barcelona vs Atlético · Más de 2.5 goles</div><div class=ln>Newcastle vs Man. United · Más de 1.5 goles</div></div><div class=pr><b>@ 1.53</b><div class=stamp>GANÓ</div></div></div>
<div class=row><div class=mid><div class=lg><em>●</em>2DA INVERSIÓN DEL DÍA</div><div class=ln>Real Sociedad vs Real Madrid · Menos de 26.5 faltas</div><div class=ln>Brentford vs Arsenal · Más de 1.5 goles</div></div><div class=pr><b>@ 1.59</b><div class=stamp>GANÓ</div></div></div>
<div class=row><div class=mid><div class=lg><em>●</em>RECOMENDACIÓN DEL DÍA</div><div class=ln>Real Sociedad vs Real Madrid · Más de 2.5 goles</div><div class=ln>Aston Villa vs Everton · Más de 8 corners</div></div><div class=pr><div class=stamp>GANÓ</div></div></div>
<div class=day><span>JUEVES 3 DIC</span><b>2 de 2 ✓</b></div>
<div class=row><div class=mid><div class=lg><em>●</em>INVERSIÓN DEL DÍA</div><div class=ln>Tottenham vs Fulham · Fulham más de 0.5 goles</div></div><div class=pr><b>@ 1.52</b><div class=stamp>GANÓ</div></div></div>
<div class=row><div class=mid><div class=lg><em>●</em>RECOMENDACIÓN DEL DÍA</div><div class=ln>Real Ávila vs Getafe · Real Ávila +2 (hándicap)</div><div class=ln>Juventus vs Sassuolo · Juventus menos de 3.5 goles</div></div><div class=pr><div class=stamp>GANÓ</div></div></div>
 <div class=bar></div><div class=code></div>
</div>
<div class=cta><div class=k>Un canal ganador · 100 % gratis</div><div class=h>Entra hoy y <span>cobra con nosotros</span></div>
 <div class=box><small>Canal de Telegram</small><b>LIBRATIPSTER</b><em>Más de 1.900 personas ya están dentro</em></div>
 <div class=foot>Apuesta con responsabilidad · +18</div></div>
</div></body></html>'''
page = PAGE.replace("{{LION}}", sd.b64("lion.png")).replace("{{WORD}}", sd.b64("word.png"))
out = os.path.join(sd.HERE, "libra_anuncio_free.png")
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1080, "height": 1440})
    pg.set_content(page, wait_until="networkidle")
    pg.wait_for_timeout(900)
    pg.screenshot(path=out)
    b.close()
LINK = "https://t.me/+11bMvt8Fk-szY2Nh"
cap = (
    "<b><i>8 TICKETS GANADOS EN 4 DÍAS. Y NO PAGASTE NADA.</i></b>\n\n"
    "<i>Desde el lunes hasta hoy jueves, en el canal gratis cerraron 8 de 9 tickets, todos publicados antes de que rodara el balón.</i>\n\n"
    "<i>Lo que más me alegra no es el número: es ver cómo la gente que se ha ido uniendo estos días se ha dado cuenta del valor. "
    "Un canal ganador, transparente, donde todo se ve de frente.</i>\n\n"
    "<i>Aquí no vendemos humo: una inversión del día, una recomendación del día, stake claro y control de banca. "
    "Así se gana a largo plazo, con cabeza y con un equipo que te acompaña.</i>\n\n"
    "👉 <b><i>Entra gratis hoy mismo</i></b>\n" + LINK + "\n\n"
    "<i>Mañana puede ser tu ticket el que caiga.</i>\n\n"
    "<b><i>Apuesta con responsabilidad (+18)</i></b>")
print("Imagen:", out, "| texto:", len(html.unescape(cap)), "caracteres")
assert len(html.unescape(cap)) <= 1024
with open(out, "rb") as f:
    img = f.read()
r = g.tg_call("sendPhoto", {"chat_id": g.PRUEBA_CHAT, "caption": cap, "parse_mode": "HTML"}, {"photo": ("libra.png", "image/png", img)})
print("Telegram (canal de trabajo):", "OK" if r.get("ok") else f"FALLO {r.get('error')}")
if not r.get("ok"):
    raise SystemExit(1)
