"""Ticket recreado (Funbet combinada de 7, 09/12): imagen cuadrada enviada SOLO al canal de trabajo."""
import os
import ganados_free as g
sd = g.sd
PICKS = [
 ("Arsenal vs Real Madrid", "Más de 2 goles", "1.30"),
 ("Borussia Dortmund vs Inter de Milán", "Doble oportunidad 1 o 2", "1.31"),
 ("LASK Linz vs Fenerbahce", "Más de 2.5 goles", "1.42"),
 ("RC Lens vs Bodo/Glimt", "Bodo/Glimt: más de 1 gol", "1.28"),
 ("Liverpool vs Porto", "Más de 8.5 tiros a puerta", "1.27"),
 ("PSV Eindhoven vs Atlético de Madrid", "Atlético de Madrid o empate", "1.28"),
 ("VfB Stuttgart vs Lille", "VfB Stuttgart o empate", "1.36"),
]
TOTAL = "6.83"
rows = "".join(
 f'<div class=r><div class=n>{i}</div><div class=m><div class=t>{t}</div><div class=p>{p}</div></div><div class=q>{q}</div></div>'
 for i,(t,p,q) in enumerate(PICKS, 1))
HTML = """<!doctype html><html><head><meta charset=utf8><style>@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap");
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1080px;background:#0C0E14;font-family:'Inter','Helvetica Neue',Arial,sans-serif;color:#F2EEE3;position:relative;overflow:hidden}
.bg{position:absolute;inset:0;background:radial-gradient(600px 420px at 8% 2%,rgba(214,40,31,.20),transparent 70%),radial-gradient(700px 500px at 50% 55%,rgba(24,170,98,.16),transparent 70%),radial-gradient(640px 360px at 92% 4%,rgba(231,199,102,.16),transparent 70%)}
.stage{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:20px 0 18px}
.top{display:flex;align-items:center;gap:16px}.top img.l{width:56px}.top img.w{width:134px;border-radius:5px}
.k{margin-top:8px;font-size:34px;letter-spacing:.3em;color:#E7C766;font-weight:800;text-transform:uppercase}
.ticket{position:relative;margin-top:14px;width:960px;background:linear-gradient(180deg,#161B27,#10141D);border:2px solid rgba(231,199,102,.45);border-radius:26px;box-shadow:0 18px 50px rgba(0,0,0,.55)}
.hd{display:flex;justify-content:space-between;align-items:center;padding:16px 30px 14px;border-bottom:3px dashed rgba(231,199,102,.35)}
.hd .a{font-size:30px;font-weight:900;letter-spacing:.08em;text-transform:uppercase}
.hd .b{font-size:22px;font-weight:700;color:#9AA6B8;letter-spacing:.05em;text-align:right;line-height:1.25}
.hd .b b{color:#7CF0B4}
.list{padding:6px 24px 4px}
.r{display:flex;align-items:center;gap:16px;padding:10px 6px;border-bottom:1.5px dotted rgba(255,255,255,.14)}
.r:last-child{border-bottom:none}
.n{flex:none;width:44px;height:44px;border-radius:12px;background:#1E2535;border:2px solid #2C364B;color:#E7C766;font-weight:900;font-size:24px;display:flex;align-items:center;justify-content:center}
.m{flex:1;min-width:0}
.t{font-size:33px;font-weight:800;line-height:1.1;color:#F2EEE3;white-space:nowrap;letter-spacing:-.01em}
.p{font-size:27px;font-weight:700;color:#7CF0B4;margin-top:4px;line-height:1.1}
.q{flex:none;min-width:104px;text-align:center;padding:9px 0;border-radius:14px;background:linear-gradient(180deg,#6FF0A8,#18AA62);color:#06150D;font-size:32px;font-weight:900;box-shadow:0 6px 16px rgba(24,170,98,.30)}
.perf{position:absolute;left:-2px;right:-2px;height:0}
.ft{display:flex;justify-content:space-between;align-items:center;padding:14px 30px 16px;border-top:3px dashed rgba(231,199,102,.35);background:linear-gradient(180deg,rgba(24,170,98,.16),rgba(24,170,98,.04));border-radius:0 0 24px 24px}
.ft .l{font-size:23px;font-weight:700;color:#9AA6B8;letter-spacing:.14em;text-transform:uppercase;line-height:1.3}
.ft .l b{display:block;color:#F2EEE3;font-size:30px;letter-spacing:.06em}
.ft .c{font-size:92px;font-weight:900;letter-spacing:-.03em;line-height:1;background:linear-gradient(180deg,#8CF5BC,#18AA62 70%,#0E7A45);-webkit-background-clip:text;color:transparent}
.ft .c small{display:block;font-size:20px;font-weight:800;letter-spacing:.2em;color:#9AA6B8;-webkit-text-fill-color:#9AA6B8;text-align:right;margin-bottom:2px}
.foot{margin-top:auto;font-size:20px;color:#8590A0}
</style></head><body><div class=bg></div><div class=stage>
<div class=top><img class=l src="data:image/png;base64,{{LION}}"><img class=w src="data:image/png;base64,{{WORD}}"></div>
<div class=k>Funbet</div>
<div class=ticket>
 <div class=hd><div class=a>Combinada · 7 picks</div><div class=b>Champions League<br><b>09/12/2026</b></div></div>
 <div class=list>{{ROWS}}</div>
 <div class=ft><div class=l>Stake<b>1</b></div><div class=c><small>CUOTA TOTAL</small>{{TOTAL}}</div></div>
</div>
<div class=foot>Apuesta con responsabilidad · +18</div>
</div></body></html>"""
page = HTML.replace("{{LION}}", sd.b64("lion.png")).replace("{{WORD}}", sd.b64("word.png")).replace("{{ROWS}}", rows).replace("{{TOTAL}}", TOTAL)
out = os.path.join(sd.HERE, "libra_ticket_diseno.png")
g.render_cuadrada(page, out)
with open(out, "rb") as f:
    img = f.read()
r = g.tg_call("sendPhoto", {"chat_id": g.PRUEBA_CHAT}, {"photo": ("ticket.png", "image/png", img)})
print("Telegram (canal de trabajo):", "OK" if r.get("ok") else f"FALLO {r.get('error')}")
if not r.get("ok"):
    raise SystemExit(1)
