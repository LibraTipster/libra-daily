"""Resultados de los ultimos 3 dias (tickets del Premium) + picks ganados de la app, en dos versiones: Premium y Free.
DESTINO=prueba (por defecto): propuesta en el canal de trabajo "LibraBot - Claude - Picks" para que Alejandro la acepte.
DESTINO=real: publica la version Premium en el Premium y la Free en el Free. QUE = ambos | premium | free.
Los conteos de tickets (DIAS) los dicta Alejandro / Tickets Libra; los picks de la app se leen de Notion."""
import html, os
import ganados_free as g
sd = g.sd

PREMIUM_CHAT = "-1002388086978"   # Libra Academy VIP
# (etiqueta, ganados, total)
DIAS = [("DOM 13 DIC", 3, 3), ("LUN 14 DIC", 7, 11), ("MAR 15 DIC", 3, 3)]
FECHA_AYER = os.environ.get("FECHA_AYER", "2026-12-14")
FECHA_HOY = os.environ.get("FECHA_HOY", "2026-12-15")
LINK = "https://www.libratipster.online/premium"
GAN = sum(d[1] for d in DIAS)
TOT = sum(d[2] for d in DIAS)
PCT = round(100 * GAN / TOT)


def picks_app():
    """Picks ganados en la app (sistema + categoria Tipster) entre ayer y hoy."""
    if os.environ.get("N_APP"):
        return int(os.environ["N_APP"])
    n = 0
    for f in (FECHA_AYER, FECHA_HOY):
        gan, _pend = g.fetch_ganados(f)
        tipg, _pe, _pd = g.fetch_tipster(f)
        n += len(gan) + len(tipg)
        print(f"{f}: {len(gan)} picks del sistema + {len(tipg)} Tipster ganados")
    return n


def fila(lbl, gan, tot):
    cajas = "".join('<i class=ok>&#10003;</i>' if i < gan else '<i class=no>&#10005;</i>' for i in range(tot))
    perfecto = gan == tot
    badge = '<span class=pf>D&Iacute;A PERFECTO</span>' if perfecto else f'<span class=nt>{tot - gan} fallaron</span>'
    return (f'<div class="dia{" per" if perfecto else ""}"><div class=d>{lbl}</div><div class=cj>{cajas}</div>'
            f'<div class=sc><b>{gan}<u>/{tot}</u></b>{badge}</div></div>')


CSS = """@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap");
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1080px;background:#0C0E14;font-family:'Inter','Helvetica Neue',Arial,sans-serif;color:#F2EEE3;position:relative;overflow:hidden}
.bg{position:absolute;inset:0;background:radial-gradient(600px 420px at 8% 2%,rgba(214,40,31,.20),transparent 70%),radial-gradient(760px 520px at 50% 58%,rgba(24,170,98,.17),transparent 70%),radial-gradient(640px 360px at 92% 4%,rgba(231,199,102,.16),transparent 70%)}
.stage{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:20px 0 18px}
.top{display:flex;align-items:center;gap:16px}.top img.l{width:56px}.top img.w{width:134px;border-radius:5px}
.k{margin-top:10px;font-size:26px;letter-spacing:.26em;color:#E7C766;font-weight:800;text-transform:uppercase}
.big{margin-top:0;display:flex;align-items:baseline;justify-content:center;line-height:.9}
.big .a{font-size:210px;font-weight:900;letter-spacing:-.05em;background:linear-gradient(180deg,#7CF0B4,#18AA62 75%,#0E7A45);-webkit-background-clip:text;color:transparent}
.big .b{font-size:120px;font-weight:900;letter-spacing:-.04em;color:rgba(124,240,180,.62);margin-left:4px}
.t{margin-top:-4px;font-size:44px;font-weight:900;letter-spacing:.2em;color:#F2EEE3}
.pill{margin-top:10px;padding:7px 38px;border-radius:999px;font-size:36px;font-weight:900;color:#fff;letter-spacing:.02em;background:linear-gradient(90deg,#C8201F,#E7943A 70%,#E7C766)}
.dias{margin-top:26px;width:960px;display:flex;flex-direction:column;gap:14px}
.dia{display:flex;align-items:center;gap:18px;padding:14px 20px;border-radius:18px;background:linear-gradient(180deg,#161B27,#10141D);border:1.5px solid #2A3347}
.dia.per{border-color:rgba(231,199,102,.55);background:linear-gradient(180deg,rgba(231,199,102,.10),#10141D)}
.dia .d{flex:none;width:170px;font-size:26px;font-weight:900;letter-spacing:.06em;color:#E7C766}
.dia .cj{flex:1;display:flex;gap:7px;flex-wrap:wrap}
.dia i{font-style:normal;width:34px;height:34px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900}
.dia i.ok{background:linear-gradient(180deg,#6FF0A8,#18AA62);color:#06150D;box-shadow:0 4px 10px rgba(24,170,98,.35)}
.dia i.no{background:#1B2130;border:1.5px solid #2C364B;color:#6F7A8E}
.dia .sc{flex:none;width:200px;text-align:right}
.dia .sc b{display:block;font-size:42px;font-weight:900;line-height:1;color:#F2EEE3}
.dia .sc b u{text-decoration:none;font-size:26px;color:#8FA0B8}
.dia .pf{display:inline-block;margin-top:4px;padding:3px 12px;border-radius:999px;background:#E7C766;color:#2A1D00;font-size:16px;font-weight:900;letter-spacing:.12em}
.dia .nt{display:inline-block;margin-top:4px;font-size:17px;font-weight:700;color:#8FA0B8;letter-spacing:.06em}
.sub{margin-top:24px;text-align:center;font-size:29px;font-weight:700;color:#F2EEE3;line-height:1.3}
.sub b{color:#7CF0B4;font-weight:900}
.box{margin-top:22px;width:960px;border:1.5px solid rgba(80,214,150,.6);border-radius:18px;padding:11px 10px;text-align:center;background:linear-gradient(180deg,rgba(24,170,98,.34),rgba(24,170,98,.08))}
.box b{display:block;font-size:38px;font-weight:900;letter-spacing:-.01em;color:#F2EEE3}
.box b s{color:#9DB3A8}
.box em{display:block;font-style:normal;font-size:21px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#7CF0B4;margin-top:3px}
.foot{margin-top:auto;font-size:19px;color:#8590A0}
"""


def pagina(kicker, caja_a, caja_b, n_app):
    filas = "".join(fila(*d) for d in DIAS)
    html_ = (f'<!doctype html><html><head><meta charset=utf8><style>{CSS}</style></head><body><div class=bg></div><div class=stage>'
             f'<div class=top><img class=l src="data:image/png;base64,{{{{LION}}}}"><img class=w src="data:image/png;base64,{{{{WORD}}}}"></div>'
             f'<div class=k>{kicker}</div>'
             f'<div class=big><span class=a>{GAN}</span><span class=b>/{TOT}</span></div>'
             f'<div class=t>TICKETS GANADOS</div><div class=pill>{PCT} % DE ACIERTO</div>'
             f'<div class=dias>{filas}</div>'
             f'<div class=sub>+ <b>{n_app}</b> picks ganados en la app<br>entre ayer y hoy</div>'
             f'<div class=box><b>{caja_a}</b><em>{caja_b}</em></div>'
             f'<div class=foot>Apuesta con responsabilidad &middot; +18</div></div></body></html>')
    return html_.replace("{{LION}}", sd.b64("lion.png")).replace("{{WORD}}", sd.b64("word.png"))


def textos(n_app):
    prem = (
        f"<b><i>🔥 {GAN} TICKETS GANADOS EN 3 DÍAS</i></b>\n\n"
        "<i>El domingo cerramos en verde: día perfecto. Ayer lunes, 7 tickets ganados de 11 inversiones. "
        "Y hoy martes, 3 de 3: otro día perfecto.</i>\n\n"
        f"<i>Tres jornadas, {TOT} tickets reales, todos publicados antes de que rodara el balón: "
        f"{GAN} ganados, {PCT} % de acierto. Y dentro de la aplicación, +{n_app} picks ganados entre ayer y hoy.</i>\n\n"
        "<i>Gracias por confiar en el proceso: stake claro, control de banca y constancia. "
        "Así se construyen los resultados.</i>\n\n"
        "<b><i>Apuesta con responsabilidad (+18)</i></b>")
    free = (
        f"<b><i>🔥 {GAN} TICKETS GANADOS EN 3 DÍAS EN EL PREMIUM</i></b>\n\n"
        "<i>Domingo: día perfecto. Ayer lunes, 7 ganados de 11 inversiones. Hoy martes, 3 de 3: otro día perfecto.</i>\n\n"
        f"<i>{TOT} tickets reales, todos publicados antes de jugarse: {GAN} ganados, {PCT} % de acierto. "
        f"Y en la aplicación, +{n_app} picks ganados entre ayer y hoy.</i>\n\n"
        "<i>Esto es lo que ven los miembros cada día. La promo del mes sigue activa: 1 mes por <b>$15</b> "
        "(<s>$30</s>).</i>\n\n"
        f'👉 <b><i><a href="{LINK}">Entra al Premium aquí y aprovecha las promociones</a></i></b>\n\n'
        "<b><i>Apuesta con responsabilidad (+18)</i></b>")
    for t in (prem, free):
        assert len(html.unescape(t)) <= 1024, len(html.unescape(t))
    return prem, free


def construir():
    n_app = picks_app()
    prem_img = os.path.join(sd.HERE, "libra_resultado_premium.png")
    free_img = os.path.join(sd.HERE, "libra_resultado_free.png")
    g.render_cuadrada(pagina("Resultados · últimos 3 días · Premium", "Tickets reales · publicados antes de jugarse",
                             "Gracias por estar dentro", n_app), prem_img)
    g.render_cuadrada(pagina("Resultados del Premium · últimos 3 días", "Promo del mes · 1 mes $15 <s>$30</s>",
                             "libratipster.online/premium", n_app), free_img)
    prem_t, free_t = textos(n_app)
    return n_app, prem_img, prem_t, free_img, free_t


def enviar(chat, img, cap):
    with open(img, "rb") as f:
        data = f.read()
    r = g.tg_call("sendPhoto", {"chat_id": chat, "caption": cap, "parse_mode": "HTML"}, {"photo": ("libra.png", "image/png", data)})
    print(chat, "OK" if r.get("ok") else f"FALLO {r.get('error')}")
    if not r.get("ok"):
        raise SystemExit(1)


if __name__ == "__main__":
    destino = (os.environ.get("DESTINO") or "prueba").strip().lower()
    que = (os.environ.get("QUE") or "ambos").strip().lower()
    n_app, prem_img, prem_t, free_img, free_t = construir()
    print(f"{GAN}/{TOT} tickets ({PCT} %), {n_app} picks de la app")
    if destino == "real":
        if que in ("ambos", "premium"):
            enviar(PREMIUM_CHAT, prem_img, prem_t)
        if que in ("ambos", "free"):
            enviar(g.FREE_CHAT, free_img, free_t)
    else:
        for nombre, img, cap, q in (("PREMIUM", prem_img, prem_t, "premium"), ("FREE", free_img, free_t, "free")):
            if que in ("ambos", q):
                g.tg_call("sendMessage", {"chat_id": g.PRUEBA_CHAT, "text": f"PROPUESTA · {nombre} · responde OK para publicarla en el canal {nombre}"})
                enviar(g.PRUEBA_CHAT, img, cap)
