#!/usr/bin/env python3
"""Libra Tipster: mensaje diario para el canal FREE con los picks que se GANARON HOY en la app Libra Picks.

Arma una imagen (diseño oscuro y dorado de Libra) con los picks ganados del dia y la envia con el bot de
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
"""
import datetime as dt, html, json, os, sys, time, urllib.request, urllib.error, uuid

import send_daily as sd  # reutiliza lectura de Notion, imagen y marca de la imagen diaria

# ---------------------------------------------------------------- CONFIGURACION (editable)
FREE_CHAT = "-1002008608519"      # canal Free LIBRATIPSTER
PRUEBA_CHAT = "-1004487273513"    # canal de trabajo "LibraBot - Claude - Picks"
LINK_PREMIUM = "https://www.libratipster.online/premium"
# Planes del Premium (precios de la tienda, 02/12): (nombre, precio, precio_antes o None)
PLANES = [
    ("1 día", "$5", None),
    ("15 días", "$11.04", "$12.99"),
    ("1 mes", "$15", "$20"),
]
MAX_CARDS = 4
# Titular e intro por dia de la semana (lunes=0) para no repetir siempre el mismo mensaje.
VARIANTES = [
    ("🔥 ¡Arrancamos la semana en verde!", "Así se ve un lunes con Libra Picks."),
    ("💚 ¡Martes de picks en verde!", "Mira cómo quedó la jornada de hoy."),
    ("🏆 ¡Mitad de semana y seguimos sumando!", "Estos fueron los que cayeron hoy."),
    ("⚡ ¡Jueves con picks ganados!", "Así cerramos el día en la app."),
    ("🚀 ¡Viernes en verde!", "Antes del fin de semana, mira lo que se ganó hoy."),
    ("🔥 ¡Sábado de fútbol y picks ganados!", "Así se vivió la jornada en la app."),
    ("🦁 ¡Domingo en verde!", "Cerramos el fin de semana así."),
]
# ----------------------------------------------------------------------------------------

ICONOS = sd.ICONOS

TEMPLATE = """<!doctype html><html><head><meta charset=utf8><style>@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap");
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1350px;background:#0C0E14;font-family:'Inter','Helvetica Neue',Arial,sans-serif;color:#F2EEE3;position:relative;overflow:hidden}
.bg{position:absolute;inset:0;background:radial-gradient(620px 460px at 8% 2%,rgba(214,40,31,.20),transparent 70%),radial-gradient(620px 460px at 96% 98%,rgba(214,40,31,.14),transparent 70%),radial-gradient(760px 520px at 50% 34%,rgba(231,199,102,.13),transparent 70%)}
.top{position:absolute;left:0;right:0;top:32px;display:flex;align-items:center;justify-content:center;gap:18px}
.top img.l{width:60px}.top img.w{width:138px;border-radius:5px}
.ticket::before{content:"";position:absolute;left:0;right:0;top:0;height:9px;border-radius:14px 14px 0 0;background:linear-gradient(90deg,#B3171C,#E23A2E 45%,#E7C766)}
.ticket{position:absolute;left:110px;right:110px;top:118px;background:#F4ECD8;color:#16130B;border-radius:14px 14px 0 0;padding:30px 44px 0;box-shadow:0 30px 70px rgba(0,0,0,.55)}
.ticket::after{content:"";position:absolute;left:0;right:0;top:calc(100% - 1px);height:19px;background:radial-gradient(circle at 12px 19px,transparent 10px,#F4ECD8 11px) repeat-x;background-size:24px 19px}
.th{display:flex;justify-content:space-between;font-size:18px;letter-spacing:.3em;font-weight:700;color:#B3171C;text-transform:uppercase}
.th b{color:#16130B}
.big{display:flex;align-items:baseline;gap:16px;margin-top:6px}
.big .n{font-size:96px;font-weight:900;letter-spacing:-.05em;line-height:.95;color:#16130B}
.big .t{font-size:30px;white-space:nowrap;font-weight:800;letter-spacing:.02em;text-transform:uppercase;line-height:1.1}
.big .t i{display:block;font-style:normal;font-size:19px;letter-spacing:.2em;color:#8A5A3A;font-weight:600;margin-top:5px}
.sep{position:relative;margin:12px -44px 2px;border-top:3px dashed #B9AD8A}
.sep::before,.sep::after{content:"";position:absolute;top:-17px;width:32px;height:32px;border-radius:50%;background:#0C0E14}
.sep::before{left:-16px}.sep::after{right:-16px}
.row{display:flex;align-items:center;gap:20px;padding:13px 0;border-bottom:2px dotted #BDB296;position:relative}
.mid{flex:1;min-width:0}
.lg{font-size:15px;letter-spacing:.2em;text-transform:uppercase;color:#7A7154;font-weight:700}
.lg em{font-style:normal;color:#C0261D;margin-right:6px}
.mt{font-size:30px;font-weight:800;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.015em}
.pk{font-size:22px;color:#4C4531;margin-top:1px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pr{text-align:right;flex:none;display:flex;align-items:center;gap:20px}
.pr b{font-size:27px;font-weight:800;color:#16130B}
.stamp{font-size:20px;font-weight:900;letter-spacing:.16em;color:#168A5B;border:3px solid #168A5B;border-radius:8px;padding:5px 11px 5px 14px;transform:rotate(-6deg);opacity:.92}
.row.small{padding:10px 0}
.row.small .mt{font-size:26px;margin-top:2px}
.row.small .pk{font-size:19px}
.row.small .pr b{font-size:23px}
.stamp.live{color:#B9770E;border:3px dashed #C98A18;font-size:15px;letter-spacing:.12em;padding:5px 10px;transform:rotate(-4deg)}
.sec{margin-top:8px;font-size:15px;letter-spacing:.28em;font-weight:800;color:#B9770E;text-transform:uppercase}
.more{margin:12px 0 8px;padding:12px 14px;background:#16130B;border-radius:9px;text-align:center;font-size:21px;font-weight:600;color:#E9DFC2;letter-spacing:.01em}
.more b{color:#E7C766;font-weight:800}
.bar{margin:4px -2px 0;height:38px;background:repeating-linear-gradient(90deg,#2B1411 0 3px,transparent 3px 7px,#2B1411 7px 8px,transparent 8px 13px,#2B1411 13px 17px,transparent 17px 19px);opacity:.9;border-bottom:4px solid #B3171C}
.code{height:22px}
.cta{position:absolute;left:84px;right:84px;bottom:76px;text-align:center}
.cta .k{font-size:18px;letter-spacing:.32em;color:#E7C766;text-transform:uppercase;font-weight:700}
.cta .h{font-size:36px;font-weight:800;letter-spacing:-.02em;margin-top:8px}
.plans{margin-top:16px;display:flex;gap:16px;justify-content:center}
.pl{flex:1;border:1.5px solid rgba(231,199,102,.55);border-radius:18px;padding:10px 8px 8px;background:linear-gradient(180deg,rgba(214,40,31,.14),rgba(231,199,102,.05))}
.pl small{display:block;font-size:16px;letter-spacing:.24em;color:#A9AEBB;text-transform:uppercase;font-weight:600}
.pl b{display:block;font-size:36px;font-weight:800;letter-spacing:-.02em;margin-top:3px;color:#F2EEE3}
.pl s{display:block;font-size:18px;color:#737A8B;min-height:23px}
.foot{position:absolute;left:0;right:0;bottom:34px;text-align:center;font-size:16px;color:#5F6676}
</style></head><body><div class=bg></div>
<div class=top><img class=l src="data:image/png;base64,{{LION}}"><img class=w src="data:image/png;base64,{{WORD}}"></div>
<div class=ticket>
 <div class=th><span>Boleto del día</span><b>{{FECHA}}</b></div>
 <div class=big><div class=n>{{NUM}}</div><div class=t>{{LABEL}}<i>en la aplicación Libra Picks</i></div></div>
 <div class=sep></div>
{{CARDS}}
{{MORE}}
 <div class=bar></div><div class=code></div>
</div>
<div class=cta><div class=k>La aplicación ya está lanzada</div><div class=h>Consíguela en el Premium · en promoción</div>
 <div class=plans>{{PLANES}}</div></div>
<div class=foot>Apuesta con responsabilidad · +18 · Los picks son análisis, no garantía de resultado</div>
</body></html>
"""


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


def planes_html():
    out = []
    for nombre, precio, antes in PLANES:
        s = f"<s>{html.escape(antes)}</s>" if antes else "<s></s>"
        out.append(f"<div class=pl><small>{html.escape(nombre)}</small><b>{html.escape(precio)}</b>{s}</div>")
    return "".join(out)


def render_html(shown, total, target, pend_shown=None, pend_total=0):
    pend_shown = pend_shown or []
    d = dt.date.fromisoformat(target)
    fecha = f"{sd.DIAS[d.weekday()]} {d.day} {sd.MESES[d.month - 1]}"

    def fila(x, vivo=False):
        liga = html.escape(str(x["liga"] or "")).upper()
        hora = sd.fmt_hora(x["hora"])
        top = " · ".join(s for s in (liga, hora) if s)
        marca = "<em>★</em>" if x["fuego"] else ""
        cuota = f"<b>@ {x['cuota']:.2f}</b>" if x.get("cuota") else ""
        sello = "<span class='stamp live'>PENDIENTE</span>" if vivo else "<span class=stamp>GANÓ</span>"
        cls = "row small" if vivo else "row"
        return f"""<div class="{cls}"><div class=mid><div class=lg>{marca}{top}</div><div class=mt>{html.escape(x['partido'])}</div><div class=pk>{html.escape(x['seleccion'] or '')}</div></div>
<div class=pr>{cuota}{sello}</div></div>"""

    rows = [fila(x) for x in shown]
    if pend_shown:
        rows.append("<div class=sec>⏳ Siguen en juego</div>")
        rows += [fila(x, True) for x in pend_shown]
    resto = total - len(shown)
    resto_p = pend_total - len(pend_shown)
    partes = []
    if resto > 0:
        partes.append(f'<b>+ {resto}</b> {"ganado más" if resto == 1 else "ganados más"}')
    if resto_p > 0:
        partes.append(f'<b>+ {resto_p}</b> {"pendiente más" if resto_p == 1 else "pendientes más"}')
    more = (f'<div class=more>{" · ".join(partes)} · todo dentro de la app</div>' if partes else "")
    label = "pick ganado" if total == 1 else "picks ganados"
    return (TEMPLATE.replace("{{LION}}", sd.b64("lion.png")).replace("{{WORD}}", sd.b64("word.png"))
            .replace("{{FECHA}}", fecha).replace("{{NUM}}", str(total)).replace("{{LABEL}}", label)
            .replace("{{CARDS}}", "\n".join(rows)).replace("{{MORE}}", more).replace("{{PLANES}}", planes_html()))


def _planes_lineas():
    lineas = []
    for nombre, precio, antes in PLANES:
        extra = f" <i>(antes {html.escape(antes)})</i>" if antes else ""
        lineas.append(f"▫️ <b>{html.escape(nombre)}</b> · <b>{html.escape(precio)}</b>{extra}")
    return "\n".join(lineas)


LEGAL = "⚠️ <i>Apuesta con responsabilidad (+18). Los picks son análisis, no garantía de resultado.</i>"


def caption(total, target, variante=None, pend=0):
    """Tres textos de venta que acompañan a la imagen. variante 0, 1 o 2 (por defecto rota con el dia del año)."""
    d = dt.date.fromisoformat(target)
    if variante is None:
        variante = d.timetuple().tm_yday % 3
    n_txt = "1 pick" if total == 1 else f"{total} picks"
    verbo = "cayó" if total == 1 else "cayeron"
    link = f'👉 <b><a href="{LINK_PREMIUM}">Entra al Premium aquí</a></b>'
    planes = _planes_lineas()
    vivo = ""
    if pend > 0:
        vivo = (f"⏳ <i>Y todavía hay <b>{pend} {'pick' if pend == 1 else 'picks'} en juego o por jugar</b> esta noche.</i>\n\n")
    if variante == 0:  # RESULTADOS: prueba social + la app
        titulo, intro = VARIANTES[d.weekday()]
        return (
            f"<b><i>{titulo}</i></b>\n\n"
            f"<i>Hoy {verbo} <b>{n_txt}</b> dentro de la aplicación de Libra Picks 👆 {intro}</i>\n\n"
            f"📲 <b>La aplicación ya está lanzada</b> <i>y la consigues en el Premium:</i> todos los picks del día, "
            f"el análisis de cada uno y sus resultados, en un solo lugar.\n\n"
            f"{vivo}"
            f"💎 <b>Promoción activa en el Premium:</b>\n{planes}\n\n"
            f"{link}\n\n{LEGAL}")
    if variante == 1:  # LO QUE TE PERDISTE: urgencia suave
        return (
            f"<b><i>Esto es lo que se ganó hoy en Libra Picks 👀</i></b>\n\n"
            f"<i>{n_txt.capitalize()} en verde dentro de la app. Los miembros del Premium los tuvieron con su análisis "
            f"completo, antes de que rodara el balón.</i>\n\n"
            f"📲 <b>La aplicación ya está lanzada</b> <i>y se consigue en el Premium.</i>\n\n"
            f"{vivo}"
            f"⏳ <b>La promoción está activa ahora:</b>\n{planes}\n\n"
            f"<i>Mañana puedes ser tú quien los tenga primero.</i>\n{link}\n\n{LEGAL}")
    # variante 2 — SIN PRESION: empieza por 1 dia
    solo = PLANES[0]
    return (
        f"<b><i>¿Quieres ver cómo se trabaja por dentro? 🦁</i></b>\n\n"
        f"<i>Hoy {verbo} <b>{n_txt}</b> en la aplicación de Libra Picks. Entra al Premium y compruébalo tú mismo: "
        f"picks del día, análisis y resultados.</i>\n\n"
        f"📲 <b>La aplicación ya está lanzada.</b>\n\n"
        f"{vivo}"
        f"💎 <b>Empieza por {html.escape(solo[0])} por solo {html.escape(solo[1])}</b> <i>y decide si te quedas.</i>\n"
        f"Si prefieres más tiempo, también hay:\n"
        + "\n".join(l for l in planes.split("\n")[1:]) +
        f"\n\n{link}\n\n{LEGAL}")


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
    target = os.environ.get("TARGET_DATE") or lima_today().isoformat()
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
    else:
        ganados, pendientes = fetch_ganados(target)
    total = len(ganados)
    minimo = int(os.environ.get("MIN_GANADOS") or "1")
    pend = len(pendientes)
    print(f"Fecha {target}: {total} picks ganados, {pend} pendientes (minimo para enviar: {minimo}).")
    if total < minimo:
        print("No hay picks ganados suficientes hoy: no se envia nada.")
        return
    # con pendientes: 3 ganados + 2 pendientes en el boleto; sin pendientes: 4 ganados
    shown = elegir(ganados, 3 if pend else MAX_CARDS)
    pend_shown = elegir(pendientes, 2) if pend else []
    out = os.path.join(sd.HERE, "libra_ganados.png")
    sd.render_png(render_html(shown, total, target, pend_shown, pend), out)
    cap = caption(total, target, None, pend)
    print("Imagen:", out, "| texto:", len(html.unescape(cap)), "caracteres")
    if os.environ.get("DRY_RUN") == "1":
        for v in range(3):
            print(f"Variante {v + 1}: {len(html.unescape(caption(total, target, v, pend)))} caracteres")
        print("DRY_RUN: no se envia a Telegram.")
        return
    if destino not in ("prueba", "free"):
        raise SystemExit(f"DESTINO desconocido: {destino}")
    chat = FREE_CHAT if destino == "free" else PRUEBA_CHAT
    with open(out, "rb") as f:
        img = f.read()
    if destino == "prueba":
        # la prueba manda los 3 textos para que se elija; el Free recibe solo uno (rotativo)
        envios = [(f"🧪 <b>PRUEBA · texto {v + 1} de 3</b> (no se ha enviado al Free)\n\n" + caption(total, target, v, pend)) for v in range(3)]
    else:
        envios = [cap]
    for texto in envios:
        r = tg_call("sendPhoto", {"chat_id": chat, "caption": texto, "parse_mode": "HTML"}, {"photo": ("libra.png", "image/png", img)})
        print(f"Telegram ({destino}):", "OK" if r.get("ok") else f"FALLO {r.get('error')}")
        if not r.get("ok"):
            raise SystemExit(1)
        time.sleep(2)


if __name__ == "__main__":
    main()
#!/usr/bin/env python3
"""Libra Tipster: mensaje diario para el canal FREE con los picks que se GANARON HOY en la app Libra Picks.

Arma una imagen (diseño oscuro y dorado de Libra) con los picks ganados del dia y la envia con el bot de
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
"""
import datetime as dt, html, json, os, sys, time, urllib.request, urllib.error, uuid

import send_daily as sd  # reutiliza lectura de Notion, imagen y marca de la imagen diaria

# ---------------------------------------------------------------- CONFIGURACION (editable)
FREE_CHAT = "-1002008608519"      # canal Free LIBRATIPSTER
PRUEBA_CHAT = "-1004487273513"    # canal de trabajo "LibraBot - Claude - Picks"
LINK_PREMIUM = "https://www.libratipster.online/premium"
# Planes del Premium (precios de la tienda, 02/12): (nombre, precio, precio_antes o None)
PLANES = [
    ("1 día", "$5", None),
    ("15 días", "$11.04", "$12.99"),
    ("1 mes", "$15", "$20"),
]
MAX_CARDS = 4
# Titular e intro por dia de la semana (lunes=0) para no repetir siempre el mismo mensaje.
VARIANTES = [
    ("🔥 ¡Arrancamos la semana en verde!", "Así se ve un lunes con Libra Picks."),
    ("💚 ¡Martes de picks en verde!", "Mira cómo quedó la jornada de hoy."),
    ("🏆 ¡Mitad de semana y seguimos sumando!", "Estos fueron los que cayeron hoy."),
    ("⚡ ¡Jueves con picks ganados!", "Así cerramos el día en la app."),
    ("🚀 ¡Viernes en verde!", "Antes del fin de semana, mira lo que se ganó hoy."),
    ("🔥 ¡Sábado de fútbol y picks ganados!", "Así se vivió la jornada en la app."),
    ("🦁 ¡Domingo en verde!", "Cerramos el fin de semana así."),
]
# ----------------------------------------------------------------------------------------

ICONOS = sd.ICONOS

TEMPLATE = """<!doctype html><html><head><meta charset=utf8><style>@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap");
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1350px;background:#0C0E14;font-family:'Inter','Helvetica Neue',Arial,sans-serif;color:#F2EEE3;position:relative;overflow:hidden}
.bg{position:absolute;inset:0;background:radial-gradient(620px 460px at 8% 2%,rgba(214,40,31,.20),transparent 70%),radial-gradient(620px 460px at 96% 98%,rgba(214,40,31,.14),transparent 70%),radial-gradient(760px 520px at 50% 34%,rgba(231,199,102,.13),transparent 70%)}
.top{position:absolute;left:0;right:0;top:38px;display:flex;align-items:center;justify-content:center;gap:18px}
.top img.l{width:70px}.top img.w{width:160px;border-radius:5px}
.ticket::before{content:"";position:absolute;left:0;right:0;top:0;height:9px;border-radius:14px 14px 0 0;background:linear-gradient(90deg,#B3171C,#E23A2E 45%,#E7C766)}
.ticket{position:absolute;left:110px;right:110px;top:128px;background:#F4ECD8;color:#16130B;border-radius:14px 14px 0 0;padding:38px 44px 0;box-shadow:0 30px 70px rgba(0,0,0,.55)}
.ticket::after{content:"";position:absolute;left:0;right:0;top:calc(100% - 1px);height:19px;background:radial-gradient(circle at 12px 19px,transparent 10px,#F4ECD8 11px) repeat-x;background-size:24px 19px}
.th{display:flex;justify-content:space-between;font-size:18px;letter-spacing:.3em;font-weight:700;color:#B3171C;text-transform:uppercase}
.th b{color:#16130B}
.big{display:flex;align-items:baseline;gap:18px;margin-top:10px}
.big .n{font-size:104px;font-weight:900;letter-spacing:-.05em;line-height:.95;color:#16130B}
.big .t{font-size:32px;white-space:nowrap;font-weight:800;letter-spacing:.02em;text-transform:uppercase;line-height:1.1}
.big .t i{display:block;font-style:normal;font-size:19px;letter-spacing:.2em;color:#8A5A3A;font-weight:600;margin-top:5px}
.sep{position:relative;margin:18px -44px 4px;border-top:3px dashed #B9AD8A}
.sep::before,.sep::after{content:"";position:absolute;top:-17px;width:32px;height:32px;border-radius:50%;background:#0C0E14}
.sep::before{left:-16px}.sep::after{right:-16px}
.row{display:flex;align-items:center;gap:20px;padding:15px 0;border-bottom:2px dotted #BDB296;position:relative}
.mid{flex:1;min-width:0}
.lg{font-size:15px;letter-spacing:.2em;text-transform:uppercase;color:#7A7154;font-weight:700}
.lg em{font-style:normal;color:#C0261D;margin-right:6px}
.mt{font-size:30px;font-weight:800;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.015em}
.pk{font-size:22px;color:#4C4531;margin-top:2px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pr{text-align:right;flex:none;display:flex;align-items:center;gap:20px}
.pr b{font-size:27px;font-weight:800;color:#16130B}
.stamp{font-size:20px;font-weight:900;letter-spacing:.16em;color:#168A5B;border:3px solid #168A5B;border-radius:8px;padding:5px 11px 5px 14px;transform:rotate(-6deg);opacity:.92}
.more{margin:12px 0 8px;padding:13px 16px;background:#16130B;border-radius:9px;text-align:center;font-size:22px;font-weight:600;color:#E9DFC2;letter-spacing:.01em}
.more b{color:#E7C766;font-weight:800}
.bar{margin:6px -2px 0;height:58px;background:repeating-linear-gradient(90deg,#2B1411 0 3px,transparent 3px 7px,#2B1411 7px 8px,transparent 8px 13px,#2B1411 13px 17px,transparent 17px 19px);opacity:.9;border-bottom:4px solid #B3171C}
.code{height:26px}
.cta{position:absolute;left:84px;right:84px;bottom:92px;text-align:center}
.cta .k{font-size:18px;letter-spacing:.32em;color:#E7C766;text-transform:uppercase;font-weight:700}
.cta .h{font-size:40px;font-weight:800;letter-spacing:-.02em;margin-top:8px}
.plans{margin-top:20px;display:flex;gap:16px;justify-content:center}
.pl{flex:1;border:1.5px solid rgba(231,199,102,.55);border-radius:18px;padding:14px 8px 12px;background:linear-gradient(180deg,rgba(214,40,31,.14),rgba(231,199,102,.05))}
.pl small{display:block;font-size:16px;letter-spacing:.24em;color:#A9AEBB;text-transform:uppercase;font-weight:600}
.pl b{display:block;font-size:40px;font-weight:800;letter-spacing:-.02em;margin-top:3px;color:#F2EEE3}
.pl s{display:block;font-size:18px;color:#737A8B;min-height:23px}
.foot{position:absolute;left:0;right:0;bottom:34px;text-align:center;font-size:16px;color:#5F6676}
</style></head><body><div class=bg></div>
<div class=top><img class=l src="data:image/png;base64,{{LION}}"><img class=w src="data:image/png;base64,{{WORD}}"></div>
<div class=ticket>
 <div class=th><span>Boleto del día</span><b>{{FECHA}}</b></div>
 <div class=big><div class=n>{{NUM}}</div><div class=t>{{LABEL}}<i>en la aplicación Libra Picks</i></div></div>
 <div class=sep></div>
{{CARDS}}
{{MORE}}
 <div class=bar></div><div class=code></div>
</div>
<div class=cta><div class=k>La aplicación ya está lanzada</div><div class=h>Consíguela en el Premium · en promoción</div>
 <div class=plans>{{PLANES}}</div></div>
<div class=foot>Apuesta con responsabilidad · +18 · Los picks son análisis, no garantía de resultado</div>
</body></html>
"""


def lima_today():
    return sd.lima_today()


def fetch_ganados(target):
    """Picks de ese dia que la app muestra a los miembros (misma compuerta y tope de 4 por partido) y que salieron Ganó."""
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
    return [x for x in keep if x["resultado"] == "Ganó"]


def elegir(ganados):
    """Hasta MAX_CARDS tarjetas con variedad: primero Fuego, luego un pick por deporte, luego un pick por partido
    (siempre los de mayor cuota); si faltan, se rellena con el resto."""
    orden = sorted(ganados, key=lambda x: (not x["fuego"], -(x["cuota"] or 0)))
    shown, deportes, partidos = [], set(), set()
    def add(x):
        shown.append(x); deportes.add(x["deporte"]); partidos.add(x["partido"])
    for x in orden:
        if len(shown) < MAX_CARDS and x["fuego"] and x["partido"] not in partidos:
            add(x)
    for x in orden:
        if len(shown) < MAX_CARDS and x["deporte"] not in deportes and x["partido"] not in partidos:
            add(x)
    for x in orden:
        if len(shown) < MAX_CARDS and x["partido"] not in partidos:
            add(x)
    for x in orden:
        if len(shown) < MAX_CARDS and x not in shown:
            shown.append(x)
    return shown


def planes_html():
    out = []
    for nombre, precio, antes in PLANES:
        s = f"<s>{html.escape(antes)}</s>" if antes else "<s></s>"
        out.append(f"<div class=pl><small>{html.escape(nombre)}</small><b>{html.escape(precio)}</b>{s}</div>")
    return "".join(out)


def render_html(shown, total, target):
    d = dt.date.fromisoformat(target)
    fecha = f"{sd.DIAS[d.weekday()]} {d.day} {sd.MESES[d.month - 1]}"
    rows = []
    for x in shown:
        liga = html.escape(str(x["liga"] or "")).upper()
        hora = sd.fmt_hora(x["hora"])
        top = " · ".join(s for s in (liga, hora) if s)
        marca = "<em>★</em>" if x["fuego"] else ""
        cuota = f"<b>@ {x['cuota']:.2f}</b>" if x.get("cuota") else ""
        rows.append(f"""<div class=row><div class=mid><div class=lg>{marca}{top}</div><div class=mt>{html.escape(x['partido'])}</div><div class=pk>{html.escape(x['seleccion'] or '')}</div></div>
<div class=pr>{cuota}<span class=stamp>GANÓ</span></div></div>""")
    resto = total - len(shown)
    more = (f'<div class=more><b>+ {resto}</b> {"pick ganado más" if resto == 1 else "picks ganados más"} hoy · están dentro de la app</div>' if resto > 0 else "")
    label = "pick ganado" if total == 1 else "picks ganados"
    return (TEMPLATE.replace("{{LION}}", sd.b64("lion.png")).replace("{{WORD}}", sd.b64("word.png"))
            .replace("{{FECHA}}", fecha).replace("{{NUM}}", str(total)).replace("{{LABEL}}", label)
            .replace("{{CARDS}}", "\n".join(rows)).replace("{{MORE}}", more).replace("{{PLANES}}", planes_html()))


def _planes_lineas():
    lineas = []
    for nombre, precio, antes in PLANES:
        extra = f" <i>(antes {html.escape(antes)})</i>" if antes else ""
        lineas.append(f"▫️ <b>{html.escape(nombre)}</b> · <b>{html.escape(precio)}</b>{extra}")
    return "\n".join(lineas)


LEGAL = "⚠️ <i>Apuesta con responsabilidad (+18). Los picks son análisis, no garantía de resultado.</i>"


def caption(total, target, variante=None):
    """Tres textos de venta que acompañan a la imagen. variante 0, 1 o 2 (por defecto rota con el dia del año)."""
    d = dt.date.fromisoformat(target)
    if variante is None:
        variante = d.timetuple().tm_yday % 3
    n_txt = "1 pick" if total == 1 else f"{total} picks"
    verbo = "cayó" if total == 1 else "cayeron"
    link = f'👉 <b><a href="{LINK_PREMIUM}">Entra al Premium aquí</a></b>'
    planes = _planes_lineas()
    if variante == 0:  # RESULTADOS: prueba social + la app
        titulo, intro = VARIANTES[d.weekday()]
        return (
            f"<b><i>{titulo}</i></b>\n\n"
            f"<i>Hoy {verbo} <b>{n_txt}</b> dentro de la aplicación de Libra Picks 👆 {intro}</i>\n\n"
            f"📲 <b>La aplicación ya está lanzada</b> <i>y la consigues en el Premium:</i> todos los picks del día, "
            f"el análisis de cada uno y sus resultados, en un solo lugar.\n\n"
            f"💎 <b>Promoción activa en el Premium:</b>\n{planes}\n\n"
            f"{link}\n\n{LEGAL}")
    if variante == 1:  # LO QUE TE PERDISTE: urgencia suave
        return (
            f"<b><i>Esto es lo que se ganó hoy en Libra Picks 👀</i></b>\n\n"
            f"<i>{n_txt.capitalize()} en verde dentro de la app. Los miembros del Premium los tuvieron con su análisis "
            f"completo, antes de que rodara el balón.</i>\n\n"
            f"📲 <b>La aplicación ya está lanzada</b> <i>y se consigue en el Premium.</i>\n\n"
            f"⏳ <b>La promoción está activa ahora:</b>\n{planes}\n\n"
            f"<i>Mañana puedes ser tú quien los tenga primero.</i>\n{link}\n\n{LEGAL}")
    # variante 2 — SIN PRESION: empieza por 1 dia
    solo = PLANES[0]
    return (
        f"<b><i>¿Quieres ver cómo se trabaja por dentro? 🦁</i></b>\n\n"
        f"<i>Hoy {verbo} <b>{n_txt}</b> en la aplicación de Libra Picks. Entra al Premium y compruébalo tú mismo: "
        f"picks del día, análisis y resultados.</i>\n\n"
        f"📲 <b>La aplicación ya está lanzada.</b>\n\n"
        f"💎 <b>Empieza por {html.escape(solo[0])} por solo {html.escape(solo[1])}</b> <i>y decide si te quedas.</i>\n"
        f"Si prefieres más tiempo, también hay:\n"
        + "\n".join(l for l in planes.split("\n")[1:]) +
        f"\n\n{link}\n\n{LEGAL}")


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
    target = os.environ.get("TARGET_DATE") or lima_today().isoformat()
    if os.environ.get("SAMPLE") == "1":
        ganados = [
            {"partido": "Roma vs Lazio", "seleccion": "Menos de 3.5 goles", "liga": "Serie A", "hora": "11:00AM", "deporte": "Fútbol", "seccion": "Normal", "fuego": True, "cuota": 1.25},
            {"partido": "Musetti vs Hurkacz", "seleccion": "Gana al menos un set", "liga": "ATP Masters 1000", "hora": "7:00AM", "deporte": "Tenis", "seccion": "Normal", "fuego": False, "cuota": 1.28},
            {"partido": "Newcastle vs Everton", "seleccion": "Más de 7.5 córners", "liga": "Premier League", "hora": "3:00PM", "deporte": "Fútbol", "seccion": "Normal", "fuego": False, "cuota": 1.33},
            {"partido": "Lakers vs Suns", "seleccion": "Más de 210.5 puntos", "liga": "NBA", "hora": "8:30PM", "deporte": "Básquet", "seccion": "Normal", "fuego": False, "cuota": 1.30},
            {"partido": "NAVI vs G2", "seleccion": "NAVI gana", "liga": "CS2 Major", "hora": "1:00PM", "deporte": "E-sports", "seccion": "Normal", "fuego": False, "cuota": 1.40},
        ] + [{"partido": f"Otro {i}", "seleccion": "x", "seccion": "Normal", "fuego": False, "deporte": "Fútbol", "liga": "x", "hora": "x", "cuota": 1.3} for i in range(9)]
    else:
        ganados = fetch_ganados(target)
    total = len(ganados)
    minimo = int(os.environ.get("MIN_GANADOS") or "1")
    print(f"Fecha {target}: {total} picks ganados (minimo para enviar: {minimo}).")
    if total < minimo:
        print("No hay picks ganados suficientes hoy: no se envia nada.")
        return
    shown = elegir(ganados)
    out = os.path.join(sd.HERE, "libra_ganados.png")
    sd.render_png(render_html(shown, total, target), out)
    cap = caption(total, target)
    print("Imagen:", out, "| texto:", len(html.unescape(cap)), "caracteres")
    if os.environ.get("DRY_RUN") == "1":
        for v in range(3):
            print(f"Variante {v + 1}: {len(html.unescape(caption(total, target, v)))} caracteres")
        print("DRY_RUN: no se envia a Telegram.")
        return
    if destino not in ("prueba", "free"):
        raise SystemExit(f"DESTINO desconocido: {destino}")
    chat = FREE_CHAT if destino == "free" else PRUEBA_CHAT
    with open(out, "rb") as f:
        img = f.read()
    if destino == "prueba":
        # la prueba manda los 3 textos para que se elija; el Free recibe solo uno (rotativo)
        envios = [(f"🧪 <b>PRUEBA · texto {v + 1} de 3</b> (no se ha enviado al Free)\n\n" + caption(total, target, v)) for v in range(3)]
    else:
        envios = [cap]
    for texto in envios:
        r = tg_call("sendPhoto", {"chat_id": chat, "caption": texto, "parse_mode": "HTML"}, {"photo": ("libra.png", "image/png", img)})
        print(f"Telegram ({destino}):", "OK" if r.get("ok") else f"FALLO {r.get('error')}")
        if not r.get("ok"):
            raise SystemExit(1)
        time.sleep(2)


if __name__ == "__main__":
    main()
