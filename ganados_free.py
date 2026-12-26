#!/usr/bin/env python3
"""Mavline: mensaje diario para el canal FREE con los picks que se GANARON HOY en la app Mavline Picks.

Arma una imagen (diseño oscuro y amarillo de Mavline) con los picks ganados del dia y la envia con el bot de
Telegram al canal Free, con un texto de venta (negritas y cursiva) que invita al Premium.
Si ese dia no se gano ningun pick, no envia nada.

Variables de entorno:
  NOTION_TOKEN   clave de la integracion de Notion (solo lectura)
  BOT_TOKEN      token del bot de Telegram (el mismo de la imagen diaria del Premium)
  DESTINO        prueba (canal de trabajo, por defecto) | free (canal Free) | revisar (solo comprueba permisos del bot)
  TARGET_DATE    AAAA-MM-DD; por defecto, hoy en Lima
  DRY_RUN=1      genera la imagen pero NO la envia
  SAMPLE=1       usa datos de ejemplo (no lee Notion)
  MIN_GANADOS    minimo de picks ganados para enviar (por defecto 1)
  SI_FALTAN_REINTENTAR=1  con tickets del Premium sin liquidar no envia y deja reintentar.flag
  SOLO_TICKETS=1          solo comprueba si faltan tickets por liquidar (deja reintentar.flag) y termina
"""
import datetime as dt, html, json, os, re, sys, time, urllib.request, urllib.error, uuid

import send_daily as sd  # reutiliza lectura de Notion, imagen y marca de la imagen diaria

# ---------------------------------------------------------------- CONFIGURACION (editable)
FREE_CHAT = "-1002008608519"      # canal Free LIBRATIPSTER
PRUEBA_CHAT = "-1004487273513"    # canal de trabajo "LibraBot - Claude - Picks"
LINK_PREMIUM = "https://www.libratipster.online/premium"
# Planes del Premium (03/12, pedido de Alejandro): SOLO dos. (nombre, precio, precio anterior tachado)
# El mes con rebaja del 50 % ($30 -> $15) y 1 dia por tiempo limitado. Ya no se muestran 15 dias ni "planes premium".
PLAN_MES = ("1 mes", "$15", "$30")
PLAN_DIA = ("1 día", "$5", None)
PLANES = [PLAN_MES, PLAN_DIA]
MAX_CARDS = 4
TICKETS_DS = "fc8da454-4736-4e6e-a8a1-2b90a082fd7c"   # Notion: Tickets Libra (combinadas e inversiones publicadas)
# Titular e intro por dia de la semana (lunes=0) para no repetir siempre el mismo mensaje.
VARIANTES = [
    ("🔥 ¡Arrancamos la semana en verde!", "Así se ve un lunes con Mavline Picks."),
    ("💚 ¡Martes de picks en verde!", "Mira cómo quedó la jornada de hoy."),
    ("🏆 ¡Mitad de semana y seguimos sumando!", "Estos fueron los que cayeron hoy."),
    ("⚡ ¡Jueves con picks ganados!", "Así cerramos el día en la app."),
    ("🚀 ¡Viernes en verde!", "Antes del fin de semana, mira lo que se ganó hoy."),
    ("🔥 ¡Sábado de fútbol y picks ganados!", "Así se vivió la jornada en la app."),
    ("💛 ¡Domingo en verde!", "Cerramos el fin de semana así."),
]
# ----------------------------------------------------------------------------------------

ICONOS = sd.ICONOS

TEMPLATE = """<!doctype html><html><head><meta charset=utf8><style>@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap");
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1080px;background:#000;font-family:'Inter','Helvetica Neue',Arial,sans-serif;color:#F2EEE3;position:relative;overflow:hidden}
.bg{position:absolute;inset:0;background:url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPScyNjQnIGhlaWdodD0nMTQ2JyB2aWV3Qm94PScwIDAgMzYzIDIwMCc+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSdvJyBncmFkaWVudFVuaXRzPSd1c2VyU3BhY2VPblVzZScgeDE9JzAnIHkxPScxOTAnIHgyPSczNjAnIHkyPScwJz48c3RvcCBvZmZzZXQ9JzAnIHN0b3AtY29sb3I9JyM4RjZCMDAnLz48c3RvcCBvZmZzZXQ9Jy40NScgc3RvcC1jb2xvcj0nI0ZBQ0MxNScvPjxzdG9wIG9mZnNldD0nLjYyJyBzdG9wLWNvbG9yPScjRkZFNjgwJy8+PHN0b3Agb2Zmc2V0PScxJyBzdG9wLWNvbG9yPScjRDA5QjAwJy8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PGcgZmlsbD0ndXJsKCNvKSc+PHBhdGggZD0nTTAgMEgyNTBMMCAxMzdaJy8+PHBhdGggZD0nTTI5MiAwSDMyMkwwIDE3N1YxNjBaJy8+PHBhdGggZD0nTTM1NiAwSDM2M0wwIDIwMFYxOTZaJyBvcGFjaXR5PScuNzUnLz48L2c+PC9zdmc+) 0 0/190px auto no-repeat,url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPScyNjQnIGhlaWdodD0nMTQ2JyB2aWV3Qm94PScwIDAgMzYzIDIwMCc+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSdvJyBncmFkaWVudFVuaXRzPSd1c2VyU3BhY2VPblVzZScgeDE9JzAnIHkxPScxOTAnIHgyPSczNjAnIHkyPScwJz48c3RvcCBvZmZzZXQ9JzAnIHN0b3AtY29sb3I9JyM4RjZCMDAnLz48c3RvcCBvZmZzZXQ9Jy40NScgc3RvcC1jb2xvcj0nI0ZBQ0MxNScvPjxzdG9wIG9mZnNldD0nLjYyJyBzdG9wLWNvbG9yPScjRkZFNjgwJy8+PHN0b3Agb2Zmc2V0PScxJyBzdG9wLWNvbG9yPScjRDA5QjAwJy8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PGcgdHJhbnNmb3JtPSdyb3RhdGUoMTgwIDE4MS41IDEwMCknIGZpbGw9J3VybCgjbyknPjxwYXRoIGQ9J00wIDBIMjUwTDAgMTM3WicvPjxwYXRoIGQ9J00yOTIgMEgzMjJMMCAxNzdWMTYwWicvPjxwYXRoIGQ9J00zNTYgMEgzNjNMMCAyMDBWMTk2Wicgb3BhY2l0eT0nLjc1Jy8+PC9nPjwvc3ZnPg==) 100% 100%/190px auto no-repeat}
.stage{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:14px 0 14px}
.top{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px}
.top img.l{height:88px}.top img.w{width:112px}
.ticket{position:relative;width:900px;background:#F4ECD8;color:#16130B;border-radius:14px 14px 0 0;padding:17px 38px 0;margin-bottom:22px}
.ticket::before{content:"";position:absolute;left:0;right:0;top:0;height:8px;border-radius:14px 14px 0 0;background:#FACC15}
.ticket::after{content:"";position:absolute;left:0;right:0;top:calc(100% - 1px);height:17px;background:radial-gradient(circle at 11px 17px,transparent 9px,#F4ECD8 10px) repeat-x;background-size:22px 17px}
.th{display:flex;justify-content:space-between;font-size:18px;letter-spacing:.3em;font-weight:700;color:#7A5B00;text-transform:uppercase}
.th b{color:#16130B}
.big{display:flex;align-items:baseline;gap:14px;margin-top:4px}
.big .n{font-size:72px;font-weight:900;letter-spacing:-.05em;line-height:.95;color:#16130B}
.big .t{font-size:32px;white-space:nowrap;font-weight:800;letter-spacing:.02em;text-transform:uppercase;line-height:1.1}
.big .t i{display:block;font-style:normal;font-size:18px;letter-spacing:.2em;color:#7A5B00;font-weight:600;margin-top:4px}
.sep{position:relative;margin:8px -38px 2px;border-top:3px dashed #B9AD8A}
.sep::before,.sep::after{content:"";position:absolute;top:-15px;width:28px;height:28px;border-radius:50%;background:#000}
.sep::before{left:-14px}.sep::after{right:-14px}
.row{display:flex;align-items:center;gap:18px;padding:5px 0;border-bottom:2px dotted #BDB296;position:relative}
.mid{flex:1;min-width:0}
.lg{font-size:16px;letter-spacing:.2em;text-transform:uppercase;color:#7A7154;font-weight:700}
.lg em{font-style:normal;color:#7A5B00;margin-right:6px}
.lg u{text-decoration:none;color:#168A5B;font-weight:800}
.mt{font-size:34px;font-weight:800;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.015em}
.mt.long{font-size:28px;letter-spacing:-.025em}
.pk{font-size:25px;color:#4C4531;margin-top:0;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pr{text-align:right;flex:none;display:flex;align-items:center;gap:18px}
.pr b{font-size:32px;font-weight:800;color:#16130B}
.stamp{font-size:22px;font-weight:900;letter-spacing:.16em;color:#168A5B;border:3px solid #168A5B;border-radius:8px;padding:4px 10px 4px 12px;transform:rotate(-6deg);opacity:.92}
.row.small{padding:6px 0}
.row.small .mt{font-size:22px;margin-top:1px}
.row.small .pk{font-size:16px}
.row.small .pr b{font-size:20px}
.stamp.live{color:#B9770E;border:3px dashed #C98A18;font-size:12.5px;letter-spacing:.12em;padding:4px 8px;transform:rotate(-4deg)}
.sec{margin-top:6px;font-size:13px;letter-spacing:.28em;font-weight:800;color:#B9770E;text-transform:uppercase}
.more{margin:7px 0 5px;padding:6px 12px;background:#16130B;border-radius:9px;text-align:center;font-size:24px;font-weight:600;color:#E9DFC2;letter-spacing:.01em}
.more b{color:#FACC15;font-weight:800}
.bar{margin:3px -2px 0;height:20px;background:repeating-linear-gradient(90deg,#000 0 3px,transparent 3px 7px,#000 7px 8px,transparent 8px 13px,#000 13px 17px,transparent 17px 19px);opacity:.9;border-bottom:4px solid #FACC15}
.code{height:7px}
.cta{width:912px;text-align:center}
.cta .k{font-size:19px;letter-spacing:.32em;color:#FACC15;text-transform:uppercase;font-weight:700}
.cta .h{font-size:36px;font-weight:800;letter-spacing:-.02em;margin-top:2px}
.plans{margin-top:8px;display:flex;gap:14px;justify-content:center}
.pl{flex:1;border:1.5px solid #FACC15;border-radius:16px;padding:7px 8px 8px;background:#0A0A0A}
.pl small{display:block;font-size:18px;letter-spacing:.24em;color:#C9C9CF;text-transform:uppercase;font-weight:600}
.pl b{display:block;font-size:46px;font-weight:800;letter-spacing:-.02em;margin-top:2px;color:#F2EEE3}
.pl b s{font-size:34px;font-weight:600;color:#8C8C93;text-decoration:line-through;text-decoration-thickness:3px;margin-right:12px}
.pl em{display:block;font-style:normal;font-size:20px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#FACC15;margin-top:2px}
.foot{text-align:center;font-size:19px;color:#8C8C93;margin-top:7px}
</style></head><body><div class=bg></div>
<div class=stage>
<div class=top><img class=l src="data:image/png;base64,{{LION}}"><img class=w src="data:image/png;base64,{{WORD}}"></div>
<div class=ticket>
 <div class=th><span>Boleto del día</span><b>{{FECHA}}</b></div>
 <div class=big><div class=n>{{NUM}}</div><div class=t>{{LABEL}}<i>{{SUB}}</i></div></div>
 <div class=sep></div>
{{CARDS}}
{{MORE}}
 <div class=bar></div><div class=code></div>
</div>
<div class=cta><div class=k>La aplicación ya está lanzada</div><div class=h>Consíguela en el Premium</div>
 <div class=plans>{{PLANES}}</div><div class=foot>Apuesta con responsabilidad · +18</div></div>
</div>
</body></html>
"""


def render_cuadrada(page_html, out):
    """1080x1080: Telegram recorta en la vista previa cualquier foto mas alta que cuadrada (se perdian el logo y los precios)."""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1080, "height": 1080})
        pg.set_content(page_html, wait_until="networkidle")
        pg.wait_for_timeout(800)
        pg.screenshot(path=out)
        b.close()


def lima_today():
    return sd.lima_today()


def fetch_ganados(target):
    """Picks de ese dia que la app muestra a los miembros (misma compuerta y tope de 4 por partido): (ganados, pendientes)."""
    token = os.environ["NOTION_TOKEN"]
    hdr = {"Authorization": f"Bearer {token}", "Notion-Version": sd.NOTION_VERSION, "Content-Type": "application/json"}
    body = {"page_size": 100,
            "filter": {"and": [
                {"property": "Fecha", "date": {"equals": target}},
                {"property": "Decisión", "select": {"does_not_equal": "Descartada"}},
            ]}}
    rows, cursor = [], None
    while True:
        if cursor:
            body["start_cursor"] = cursor
        r = sd.http_json(f"https://api.notion.com/v1/data_sources/{sd.PROPUESTAS_DS}/query", body, hdr, "POST")
        for pg in r["results"]:
            p = pg["properties"]
            rows.append({
                "partido": sd.prop(p, "Partido"), "seleccion": sd.prop(p, "Selección"), "liga": sd.prop(p, "Liga"),
                "hora": sd.prop(p, "Hora"), "deporte": sd.prop(p, "Deporte") or "Fútbol",
                "seccion": sd.prop(p, "Sección") or "Normal", "fuego": bool(sd.prop(p, "Fuego")),
                "prob": sd.prop(p, "Prob. estimada (%)") or 0, "cuota": sd.prop(p, "Cuota casa"),
                "resultado": sd.prop(p, "Resultado") or "Pendiente",
                "ver": sd.prop(p, "Veredicto crítico"), "creado": pg.get("created_time"),
            })
        if not r.get("has_more"):
            break
        cursor = r["next_cursor"]
    rows = [x for x in rows if x["partido"] and sd.publicable(x)]
    # tope de la app: como maximo 4 picks Normal por partido (los de mayor probabilidad); Valor no se toca
    keep, per = [], {}
    for x in sorted(rows, key=lambda x: -(x["prob"] or 0)):
        if x["seccion"] != "Valor":
            per[x["partido"]] = per.get(x["partido"], 0) + 1
            if per[x["partido"]] > 4:
                continue
        keep.append(x)
    return ([x for x in keep if x["resultado"] == "Ganó"], [x for x in keep if x["resultado"] == "Pendiente"])


MIS_DS = "3000f12d-6ac2-4e9e-9c44-bf46b2e50701"      # Notion: Picks Libra (categoria Tipster: Origen = Mío)


def _nhdr():
    return {"Authorization": f"Bearer {os.environ['NOTION_TOKEN']}", "Notion-Version": sd.NOTION_VERSION, "Content-Type": "application/json"}


_SOBRAN = {"fc", "sv", "vfb", "as", "sco", "bk", "stade", "club", "hotspur", "united", "sc", "cf", "ac", "us"}


def _corto(partido):
    """'Tottenham Hotspur vs Arsenal' -> 'Tottenham vs Arsenal' (para que los combinados quepan en la tarjeta)."""
    def eq(n):
        w = [x for x in n.split() if x.lower() not in _SOBRAN]
        return " ".join(w) or n
    return " vs ".join(eq(t.strip()) for t in partido.split(" vs "))


def _tarjeta_ticket(titulo, nota, cuota, creado):
    """Ticket (simple o combinado con ' + ') -> tarjeta del boleto: partidos y picks de cada pata."""
    legs = [l for l in titulo.split(" + ") if l.strip()]
    ps, ss = [], []
    for l in legs:
        a, _, b = l.partition(" \u2014 ")
        ps.append(a.strip()); ss.append(b.strip())
    m = re.search(r"Liga:\s*([^.]+)", nota or "")
    if len(legs) > 1:  # combinado: titulo corto y la lista de partidos en la linea del pick (cabe sin cortarse)
        ps, ss = [f"Combinada de {len(legs)} picks"], [" · ".join(_corto(x) for x in ps)]
    liga = "" if len(legs) > 1 else (m.group(1).strip() if m else "")
    return {"partido": " + ".join(ps), "seleccion": " + ".join(x for x in ss if x), "liga": liga,
            "hora": "", "deporte": "Fútbol", "seccion": "Normal", "fuego": False, "cuota": cuota, "ticket": True,
            "creado": creado, "patas": len(legs)}


def fetch_tickets(target):
    """TODOS los tickets del Premium de ese dia (tabla Tickets Libra), sin filtrar por resultado:
    (ganados, n_perdidos, n_nulos, pendientes). Asi el boleto sabe cuantos se jugaron y cuantos faltan por liquidar."""
    body = {"page_size": 100,
            "filter": {"and": [
                {"property": "Fecha", "date": {"equals": target}},
                {"property": "Canal", "select": {"equals": "Premium"}},
            ]}}
    r = sd.http_json(f"https://api.notion.com/v1/data_sources/{TICKETS_DS}/query", body, _nhdr(), "POST")
    gan, perd, nul, pend = [], 0, 0, []
    for pg in r["results"]:
        p = pg["properties"]
        t = _tarjeta_ticket(sd.prop(p, "Ticket") or "", sd.prop(p, "Nota") or "", sd.prop(p, "Cuota total"), pg.get("created_time"))
        if not t["partido"]:
            continue
        res = sd.prop(p, "Resultado") or "Pendiente"
        if res == "Ganó": gan.append(t)
        elif res == "Perdió": perd += 1
        elif res == "Nulo": nul += 1
        else: pend.append(t)
    gan.sort(key=lambda x: x["creado"] or "")
    return gan, perd, nul, pend


def fetch_tipster(target):
    """Picks propios de Alejandro (categoria Tipster de la app = Picks Libra, Origen = Mío):
    (lista de ganados para las tarjetas, n_perdidos, n_pendientes)."""
    body = {"page_size": 100,
            "filter": {"and": [
                {"property": "Fecha", "date": {"equals": target}},
                {"property": "Origen", "select": {"equals": "Mío"}},
            ]}}
    g, pe, pd = [], 0, 0
    while True:
        r = sd.http_json(f"https://api.notion.com/v1/data_sources/{MIS_DS}/query", body, _nhdr(), "POST")
        for pg in r["results"]:
            pp = pg["properties"]
            res = sd.prop(pp, "Resultado") or "Pendiente"
            if res == "Ganó":
                if sd.prop(pp, "Partido") and sd.prop(pp, "Selección"):
                    g.append({"partido": sd.prop(pp, "Partido"), "seleccion": sd.prop(pp, "Selección"), "liga": sd.prop(pp, "Liga") or "",
                              "hora": "", "deporte": sd.prop(pp, "Deporte") or "Fútbol", "seccion": "Normal", "fuego": False,
                              "cuota": sd.prop(pp, "Cuota")})
            elif res == "Perdió": pe += 1
            elif res == "Pendiente": pd += 1
        if not r.get("has_more"):
            break
        body["start_cursor"] = r["next_cursor"]
    return g, pe, pd


def dejar_para_luego(target, pend):
    """No se envia un boleto con tickets del Premium sin liquidar (saldria con menos ganados de los reales).
    Deja reintentar.flag: el workflow termina y el reloj de Cloudflare lo relanza cada 30 min (antes esperaba encendido)."""
    print(f"Faltan {pend} tickets del Premium por liquidar: no se envia todavia; el reloj lo vuelve a intentar.")
    with open(os.path.join(sd.HERE, "reintentar.flag"), "w") as f:
        f.write(target)


def elegir(ganados, n=None):
    """Hasta MAX_CARDS tarjetas con variedad: primero Fuego, luego un pick por deporte, luego un pick por partido
    (siempre los de mayor cuota); si faltan, se rellena con el resto."""
    n = MAX_CARDS if n is None else n
    orden = sorted(ganados, key=lambda x: (not x["fuego"], -(x["cuota"] or 0)))
    shown, deportes, partidos = [], set(), set()
    def add(x):
        shown.append(x); deportes.add(x["deporte"]); partidos.add(x["partido"])
    for x in orden:
        if len(shown) < n and x["fuego"] and x["partido"] not in partidos:
            add(x)
    for x in orden:
        if len(shown) < n and x["deporte"] not in deportes and x["partido"] not in partidos:
            add(x)
    for x in orden:
        if len(shown) < n and x["partido"] not in partidos:
            add(x)
    for x in orden:
        if len(shown) < n and x not in shown:
            shown.append(x)
    return shown


def _descuento(precio, antes):
    """Porcentaje de rebaja a partir de '$15' y '$30' -> 50."""
    return round((1 - float(precio.lstrip("$")) / float(antes.lstrip("$"))) * 100)


def planes_html():
    out = []
    for nombre, precio, antes in PLANES:
        if antes:
            tag = f"{_descuento(precio, antes)} % de descuento"
            precio_html = f"<s>{html.escape(antes)}</s>{html.escape(precio)}"
        else:
            tag = "Por tiempo limitado"
            precio_html = html.escape(precio)
        out.append(f"<div class=pl><small>{html.escape(nombre)}</small><b>{precio_html}</b><em>{tag}</em></div>")
    return "".join(out)


def render_html(shown, total, target, pend_shown=None, pend_total=0, n_tickets=0, t_total=0, n_picks=0):
    pend_shown = pend_shown or []
    d = dt.date.fromisoformat(target)
    fecha = f"{sd.DIAS[d.weekday()]} {d.day} {sd.MESES[d.month - 1]}"

    def fila(x, vivo=False):
        liga = html.escape(str(x["liga"] or "")).upper()
        hora = sd.fmt_hora(x["hora"]) if x.get("hora") else ""
        top = " · ".join(s for s in (liga, hora) if s)
        if x.get("ticket"):
            top = "<u>TICKET PREMIUM</u>" + (" · " + top if top else "")
        marca = "<em>🔥</em>" if x["fuego"] else ""
        cuota = f"<b>@ {x['cuota']:.2f}</b>" if x.get("cuota") else ""
        sello = "<span class='stamp live'>PENDIENTE</span>" if vivo else "<span class=stamp>GANÓ</span>"
        cls = "row small" if vivo else "row"
        return f"""<div class="{cls}"><div class=mid><div class=lg>{marca}{top}</div><div class="mt{' long' if len(x['partido']) > 27 else ''}">{html.escape(x['partido'])}</div><div class=pk>{html.escape(x['seleccion'] or '')}</div></div>
<div class=pr>{cuota}{sello}</div></div>"""

    rows = [fila(x) for x in shown]
    if pend_shown:
        rows.append("<div class=sec>⏳ Siguen en juego</div>")
        rows += [fila(x, True) for x in pend_shown]
    resto = total - len(shown)
    resto_p = pend_total - len(pend_shown)
    partes = []
    if t_total:
        ts = sum(1 for x in shown if x.get("ticket"))
        rt, rp = n_tickets - ts, n_picks - (len(shown) - ts)
        if rt > 0:
            partes.append(f'<b>+ {rt}</b> {"ticket ganado más" if rt == 1 else "tickets ganados más"}')
        if rp > 0:
            partes.append(f'<b>+ {rp}</b> {"pick ganado" if rp == 1 else "picks ganados"} en la app')
    elif resto > 0:
        partes.append(f'<b>+ {resto}</b> {"ganado más" if resto == 1 else "ganados más"}')
    if resto_p > 0:
        partes.append(f'<b>+ {resto_p}</b> {"pendiente más" if resto_p == 1 else "pendientes más"}')
    donde = "todo dentro del Premium" if n_tickets else "todo dentro de la app"
    if t_total:
        donde = ""  # con el 9/10 ya dicho arriba, la linea queda en una sola fila
    more = (f'<div class=more>{" · ".join(partes + ([donde] if donde else []))}</div>' if partes else "")
    num = str(total)
    if t_total:
        num = f"{n_tickets}/{t_total}"
        label = "ticket ganado" if n_tickets == 1 else "tickets ganados"
        sub = f"{round(100 * n_tickets / t_total)} % de acierto en el Premium"
    elif n_tickets:
        label = "ganado hoy" if total == 1 else "ganados hoy"
        sub = "tickets del Premium y picks de la app"
    else:
        label = "pick ganado" if total == 1 else "picks ganados"
        sub = "en la aplicación Mavline Picks"
    return (TEMPLATE.replace("{{LION}}", sd.b64("lion.png")).replace("{{WORD}}", sd.b64("word.png"))
            .replace("{{FECHA}}", fecha).replace("{{NUM}}", num).replace("{{LABEL}}", label).replace("{{SUB}}", sub)
            .replace("{{CARDS}}", "\n".join(rows)).replace("{{MORE}}", more).replace("{{PLANES}}", planes_html()))


def _planes_lineas():
    out = []
    for n, p, antes in PLANES:
        if antes:
            out.append(f"▫️ <b><i>{html.escape(n)} · <s>{html.escape(antes)}</s> {html.escape(p)}</i></b> "
                       f"<i>({_descuento(p, antes)} % de descuento, mitad de precio)</i>")
        else:
            out.append(f"▫️ <b><i>{html.escape(n)} · {html.escape(p)}</i></b> <i>(por tiempo limitado)</i>")
    return "\n".join(out)


LEGAL = "⚠️ <b><i>Apuesta con responsabilidad (+18)</i></b>"


def caption(total, target, variante=None, pend=0, n_tickets=0, t_total=0):
    """Tres textos de venta que acompañan a la imagen. variante 0, 1 o 2 (por defecto rota con el dia del año).
    Todo va en cursiva; la negrita solo en titulos y frases clave."""
    d = dt.date.fromisoformat(target)
    if variante is None:
        variante = d.timetuple().tm_yday % 3
    n_picks = total - n_tickets
    if n_tickets:
        t_txt = (f"{n_tickets} de {t_total} tickets del Premium" if t_total > 1 else
                 ("1 ticket del Premium" if n_tickets == 1 else f"{n_tickets} tickets del Premium"))
        p_txt = "" if n_picks == 0 else (" y 1 pick de la app" if n_picks == 1 else f" y {n_picks} picks de la app")
        n_txt = t_txt + p_txt
        en_app = ""
        contenido = "tickets, picks del día"
    else:
        n_txt = "1 pick" if total == 1 else f"{total} picks"
        en_app = " dentro de la aplicación de Mavline Picks"
        contenido = "picks del día"
    verbo = "cayó" if total == 1 else "cayeron"
    link = f'👉 <b><i><a href="{LINK_PREMIUM}">Entra al Premium aquí y aprovecha las promociones</a></i></b>'
    planes = _planes_lineas()
    vivo = ""
    if pend > 0:
        quedan = f"Todavía queda 1 pick pendiente" if pend == 1 else f"Todavía quedan {pend} picks pendientes"
        vivo = f"⏳ <b><i>{quedan} por jugarse esta noche.</i></b> <i>Aún puede sumar más verde hoy.</i>\n\n"
    if variante == 0:  # RESULTADOS: prueba social + la app
        titulo, intro = VARIANTES[d.weekday()]
        return (
            f"<b><i>{titulo}</i></b>\n\n"
            f"<i>Hoy {verbo} <b>{n_txt}</b>{en_app} 👆 {intro}</i>\n\n"
            f"📲 <b><i>La aplicación ya está lanzada</i></b> <i>y la consigues en el Premium: todos los picks del día, "
            f"el análisis de cada uno y sus resultados, en un solo lugar.</i>\n\n"
            f"{vivo}"
            f"🔥 <b><i>Aprovecha las promociones del Premium:</i></b>\n{planes}\n\n"
            f"{link}\n\n{LEGAL}")
    if variante == 1:  # LO QUE TE PERDISTE: urgencia suave
        return (
            f"<b><i>Esto es lo que se ganó hoy en Mavline Picks 👀</i></b>\n\n"
            f"<i>{n_txt[0].upper() + n_txt[1:]} en verde{' dentro de la app' if not n_tickets else ''}. Los miembros del Premium los tuvieron con su análisis "
            f"completo, antes de que rodara el balón.</i>\n\n"
            f"📲 <b><i>La aplicación ya está lanzada</i></b> <i>y se consigue en el Premium.</i>\n\n"
            f"{vivo}"
            f"⏳ <b><i>Promociones por tiempo limitado:</i></b>\n{planes}\n\n"
            f"<i>Mañana puedes ser tú quien los tenga primero.</i>\n{link}\n\n{LEGAL}")
    # variante 2 — SIN PRESION: empieza por 1 dia
    solo = PLAN_DIA
    mes = planes.split("\n")[0]  # la linea del mes con su rebaja
    return (
        f"<b><i>¿Quieres ver cómo se trabaja por dentro? 👀</i></b>\n\n"
        f"<i>Hoy {verbo} <b>{n_txt}</b>{' en la aplicación de Mavline Picks' if not n_tickets else ''}. Entra al Premium y compruébalo tú mismo: "
        f"{contenido}, análisis y resultados.</i>\n\n"
        f"📲 <b><i>La aplicación ya está lanzada.</i></b>\n\n"
        f"{vivo}"
        f"💎 <b><i>Empieza por {html.escape(solo[0])} por solo {html.escape(solo[1])}</i></b> <i>por tiempo limitado y decide si te quedas.</i>\n"
        f"<i>Si prefieres más tiempo, aprovecha la rebaja:</i>\n{mes}\n\n"
        f"{link}\n\n{LEGAL}")


def tg_call(method, fields, files=None):
    token = os.environ["BOT_TOKEN"]
    boundary = uuid.uuid4().hex
    parts = []
    for k, v in fields.items():
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    for k, (fname, ctype, data) in (files or {}).items():
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"; filename="{fname}"\r\nContent-Type: {ctype}\r\n\r\n'.encode() + data + b"\r\n")
    parts.append(f"--{boundary}--\r\n".encode())
    req = urllib.request.Request(f"https://api.telegram.org/bot{token}/{method}", data=b"".join(parts),
                                 headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})
    ultimo = None
    for intento in range(1, 4):
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            cuerpo = e.read().decode()[:300]
            if e.code == 429 or e.code >= 500:
                ultimo = f"HTTP {e.code}"
                time.sleep(10 * intento)
                continue
            return {"ok": False, "error": f"HTTP {e.code}: {cuerpo}"}
        except OSError as e:
            ultimo = repr(e)
            print(f"Telegram intento {intento}/3 fallo: {ultimo}", flush=True)
            time.sleep(10 * intento)
    raise SystemExit(f"Telegram no respondio tras 3 intentos: {ultimo}")


def revisar():
    """Solo comprueba si el bot puede publicar en cada canal. No envia nada."""
    yo = tg_call("getMe", {})
    if not yo.get("ok"):
        raise SystemExit(f"getMe fallo: {yo}")
    bot_id = yo["result"]["id"]
    for nombre, chat in (("Free", FREE_CHAT), ("Prueba", PRUEBA_CHAT)):
        r = tg_call("getChatMember", {"chat_id": chat, "user_id": bot_id})
        if r.get("ok"):
            m = r["result"]
            print(f"{nombre}: estado={m.get('status')} puede_publicar={m.get('can_post_messages')}")
        else:
            print(f"{nombre}: NO se pudo consultar -> {r.get('error')}")


def main():
    destino = (os.environ.get("DESTINO") or "prueba").strip().lower()
    if destino == "revisar":
        revisar()
        return
    # Dia del boleto = (ahora en Lima - 12 h): un intento tardio de madrugada (GitHub retrasa los cron)
    # sigue enviando el boleto del dia anterior y no el de "hoy" vacio.
    from datetime import datetime, timedelta, timezone
    _ahora_lima = datetime.now(timezone.utc) - timedelta(hours=5)
    target = os.environ.get("TARGET_DATE") or (_ahora_lima - timedelta(hours=12)).date().isoformat()
    if os.environ.get("SOLO_TICKETS") == "1":
        # reintento del reloj: solo mira si ya se liquidaron los tickets (sin instalar el navegador)
        faltan = fetch_tickets(target)[3]
        if faltan:
            dejar_para_luego(target, len(faltan))
        else:
            print("Tickets del Premium liquidados: se genera el boleto.")
        return
    if os.environ.get("SAMPLE") == "1":
        ganados = [
            {"partido": "Roma vs Lazio", "seleccion": "Menos de 3.5 goles", "liga": "Serie A", "hora": "11:00AM", "deporte": "Fútbol", "seccion": "Normal", "fuego": True, "cuota": 1.25},
            {"partido": "Musetti vs Hurkacz", "seleccion": "Gana al menos un set", "liga": "ATP Masters 1000", "hora": "7:00AM", "deporte": "Tenis", "seccion": "Normal", "fuego": False, "cuota": 1.28},
            {"partido": "Newcastle vs Everton", "seleccion": "Más de 7.5 córners", "liga": "Premier League", "hora": "3:00PM", "deporte": "Fútbol", "seccion": "Normal", "fuego": False, "cuota": 1.33},
            {"partido": "Lakers vs Suns", "seleccion": "Más de 210.5 puntos", "liga": "NBA", "hora": "8:30PM", "deporte": "Básquet", "seccion": "Normal", "fuego": False, "cuota": 1.30},
            {"partido": "NAVI vs G2", "seleccion": "NAVI gana", "liga": "CS2 Major", "hora": "1:00PM", "deporte": "E-sports", "seccion": "Normal", "fuego": False, "cuota": 1.40},
        ] + [{"partido": f"Otro {i}", "seleccion": "x", "seccion": "Normal", "fuego": False, "deporte": "Fútbol", "liga": "x", "hora": "x", "cuota": 1.3} for i in range(9)]
        pendientes = [
            {"partido": "Flamengo vs Chapecoense", "seleccion": "Menos de 5.5 goles", "liga": "Brasileirão A", "hora": "7:30PM", "deporte": "Fútbol", "seccion": "Normal", "fuego": False, "cuota": 1.34},
            {"partido": "Santos vs Botafogo", "seleccion": "Más de 3.5 tarjetas amarillas", "liga": "Brasileirão A", "hora": "7:30PM", "deporte": "Fútbol", "seccion": "Normal", "fuego": False, "cuota": 1.21},
            {"partido": "Cruzeiro vs Internacional", "seleccion": "Doble oportunidad 1X", "liga": "Brasileirão A", "hora": "7:30PM", "deporte": "Fútbol", "seccion": "Normal", "fuego": False, "cuota": 1.35},
        ] + [{"partido": f"Pend {i}", "seleccion": "x", "seccion": "Normal", "fuego": False, "deporte": "Fútbol", "liga": "x", "hora": "x", "cuota": 1.3} for i in range(3)]
        tickets = [
            {"partido": "Emmen vs Utrecht", "seleccion": "Ambos equipos anotan", "liga": "KNVB Beker", "hora": "", "deporte": "Fútbol", "seccion": "Normal", "fuego": False, "cuota": 1.48, "ticket": True},
            {"partido": "Lyngby vs Nordsjaelland", "seleccion": "Lyngby más de 0.5 goles", "liga": "Copa de Dinamarca", "hora": "", "deporte": "Fútbol", "seccion": "Normal", "fuego": False, "cuota": 1.47, "ticket": True},
        ] if os.environ.get("SAMPLE_TICKETS") == "1" else []
        tipg, tipp, tippend = [], 1, 0
        t_perd, t_nul, t_pend = (1 if tickets else 0), 0, []
    else:
        ganados, pendientes = fetch_ganados(target)
        tipg, tipp, tippend = fetch_tipster(target)
        tickets, t_perd, t_nul, t_pend = fetch_tickets(target)
        if t_pend and destino == "free" and os.environ.get("SI_FALTAN_REINTENTAR") == "1":
            dejar_para_luego(target, len(t_pend))
            return
    ganados = ganados + tipg   # picks ganados de la app = sistema (Propuestas) + categoria Tipster
    if t_pend and destino == "free":
        # tickets del Premium aun sin liquidar en el ultimo intento: no se afirma ningun conteo de tickets (saldria con menos
        # ganados de los reales). El boleto sale solo con los picks y se avisa en el canal de trabajo.
        print(f"::warning::{len(t_pend)} tickets del Premium sin liquidar: el boleto sale solo con picks.")
        if os.environ.get("DRY_RUN") != "1":
            lista = "\n".join("• " + x["partido"][:90] for x in t_pend[:12])
            tg_call("sendMessage", {"chat_id": PRUEBA_CHAT, "text": f"⚠️ El boleto del Free salió solo con picks: faltaban {len(t_pend)} tickets del Premium por liquidar (Tickets Libra).\n{lista}"})
        tickets, t_perd = [], 0
    n_t = len(tickets)
    t_total = n_t + t_perd
    n_picks_app = len(ganados)
    total = n_picks_app + n_t
    minimo = int(os.environ.get("MIN_GANADOS") or "1")
    pend = len(pendientes) + tippend
    print(f"Fecha {target}: {len(ganados)} picks ganados (sistema + Tipster), {n_t} de {t_total} tickets del Premium ganados "
          f"({len(t_pend)} sin liquidar), {pend} picks pendientes (minimo para enviar: {minimo}).")
    if total < minimo:
        print("No hay ganados suficientes hoy: no se envia nada.")
        return
    # el boleto muestra SOLO los ganados (pedido de Alejandro): primero los tickets del Premium y luego los picks de la app;
    # los pendientes solo se mencionan en el texto
    shown = tickets[:MAX_CARDS] + elegir(ganados, MAX_CARDS - min(n_t, MAX_CARDS))
    out = os.path.join(sd.HERE, "libra_ganados.png")
    render_cuadrada(render_html(shown, total, target, n_tickets=n_t, t_total=t_total, n_picks=n_picks_app), out)
    cap = caption(total, target, None, pend, n_t, t_total)
    print("Imagen:", out, "| texto:", len(html.unescape(cap)), "caracteres")
    if os.environ.get("DRY_RUN") == "1":
        for v in range(3):
            print(f"Variante {v + 1}: {len(html.unescape(caption(total, target, v, pend, n_t, t_total)))} caracteres")
        print("DRY_RUN: no se envia a Telegram.")
        return
    if destino not in ("prueba", "free"):
        raise SystemExit(f"DESTINO desconocido: {destino}")
    chat = FREE_CHAT if destino == "free" else PRUEBA_CHAT
    with open(out, "rb") as f:
        img = f.read()
    if destino == "prueba":
        # la prueba manda los 3 textos para que se elija; el Free recibe solo uno (rotativo)
        envios = [(f"🧪 <b>PRUEBA · texto {v + 1} de 3</b> (no se ha enviado al Free)\n\n" + caption(total, target, v, pend, n_t, t_total)) for v in range(3)]
    else:
        envios = [cap]
    for texto in envios:
        r = tg_call("sendPhoto", {"chat_id": chat, "caption": texto, "parse_mode": "HTML"}, {"photo": ("mavline.png", "image/png", img)})
        print(f"Telegram ({destino}):", "OK" if r.get("ok") else f"FALLO {r.get('error')}")
        if not r.get("ok"):
            raise SystemExit(1)
        time.sleep(2)
    if destino == "free":
        # marca para el workflow: este dia ya se envio al Free (los horarios de respaldo lo leen y no repiten)
        open(os.path.join(sd.HERE, "enviado.flag"), "w").write(target)


if __name__ == "__main__":
    main()
