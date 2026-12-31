#!/usr/bin/env python3
"""CEREBRO de Libra: calibración REAL del historial de Propuestas Claude, recalculada solo cada día.
Lee todos los picks publicados (Decisión = Aceptada) ya resueltos (Ganó / Perdió; los Nulos no cuentan) y escribe en cerebro/:
  CALIBRACION.md  tabla de acierto real vs probabilidad prometida por mercado, dirección, línea, liga y sección, con veredicto por celda
  LIGAS.md        perfil de cada liga (acierto por mercado y dirección, desde cuántos picks, qué evitar)
  estadisticas.json  los mismos números para máquinas
No lleva nombres de partidos ni de jugadores (el repositorio es público): solo ligas, mercados, líneas y conteos.
Env: NOTION_TOKEN. DRY=1 imprime sin escribir archivos."""
import collections, datetime as dt, json, math, os, re, time, unicodedata, urllib.error, urllib.request

PROP_DS = "3355f707-917c-48ef-b5bc-0fe8c66fcd89"
TOKEN = os.environ.get("NOTION_TOKEN", "")
DRY = os.environ.get("DRY") == "1"
OUT = os.environ.get("CEREBRO_DIR", "cerebro")
MIN_N = 15          # muestra mínima para mandar sobre la probabilidad prometida
DAYS_RECENT = 30
PAT = re.compile(r"(?:→|->)\s*(-?\d+(?:[.,]\d+)?)\s*vs\s*(-?\d+(?:[.,]\d+)?)")
LIGA_ALIAS = {"UEFA Champions League": "Champions League", "UEFA Europa League": "Europa League", "Brasileirão Serie A": "Brasileirão A",
              "Brasileirão Serie B": "Brasileirão B", "UEFA Conference League": "Conference League", "Super League Suiza": "Super League Suiza",
              "LaLiga": "LaLiga", "La Liga": "LaLiga", "Premier League": "Premier League"}


def notion(method, path, body=None):
    for i in range(4):
        req = urllib.request.Request("https://api.notion.com/v1/" + path, method=method,
                                     data=json.dumps(body).encode() if body is not None else None,
                                     headers={"Authorization": "Bearer " + TOKEN, "Notion-Version": "2025-09-03", "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:200]
            if e.code in (429, 500, 502, 503, 504) and i < 3:
                time.sleep(2 * (i + 1)); continue
            raise RuntimeError(f"Notion HTTP {e.code} {method} {path}: {msg}")


def query_all(ds, flt):
    out, cur = [], None
    while True:
        body = {"filter": flt, "page_size": 100}
        if cur: body["start_cursor"] = cur
        r = notion("POST", f"data_sources/{ds}/query", body)
        out += r["results"]
        if not r.get("has_more"): return out
        cur = r["next_cursor"]


def val(p):
    if not p: return None
    t = p["type"]; x = p.get(t)
    if t in ("title", "rich_text"): return "".join(s.get("plain_text", "") for s in x)
    if t == "select": return x["name"] if x else None
    if t == "number": return x
    if t == "date": return (x or {}).get("start")
    return None


def direccion(sel):
    n = (sel or "").lower()
    if re.search(r"menos de", n): return "Menos"
    if re.search(r"m[aá]s de", n): return "Más"
    return "Otro"


def linea(sel):
    m = re.search(r"(?:menos|m[aá]s) de\s*(\d+(?:[.,]\d)?)", (sel or "").lower())
    return float(m.group(1).replace(",", ".")) if m else None


def alcance(sel, partido):
    """total del partido o de un equipo (el nombre del equipo aparece en la selección)"""
    n = (sel or "").lower()
    if " vs " in (partido or ""):
        for t in partido.split(" vs ", 1):
            w = [x for x in re.split(r"\W+", t.lower()) if len(x) >= 4]
            if any(x in n for x in w): return "Equipo"
    return "Total"


def liga_norm(l):
    l = (l or "Sin liga").strip()
    return LIGA_ALIAS.get(l, l)


def wilson_low(w, n, z=1.28):
    if n == 0: return 0.0
    p = w / n
    d = 1 + z * z / n
    c = p + z * z / (2 * n)
    a = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return (c - a) / d


STAKE = {"Normal": 1.0, "Valor": 0.5}   # unidades por pick según la sección (reglas de Notion)
MIN_N_DINERO = 30                        # muestra mínima con cuota para decir si una celda gana o pierde dinero


def cuota_ok(c):
    """cuota decimal plausible de Betano/1xBet; lo demás (vacío, 0, typo) no entra al cálculo de dinero"""
    return c if isinstance(c, (int, float)) and 1.01 <= c <= 20 else None


class Cell:
    __slots__ = ("g", "p", "prob", "np", "marg", "mn", "nc", "ret", "imp", "sumc", "uds", "stk")

    def __init__(self):
        self.g = self.p = self.np = self.mn = self.nc = 0
        self.prob = self.marg = self.ret = self.imp = self.sumc = self.uds = self.stk = 0.0

    def add(self, win, prob, slack, cuota=None, stake=1.0):
        if win: self.g += 1
        else: self.p += 1
        if prob is not None: self.prob += prob; self.np += 1
        if slack is not None: self.marg += slack; self.mn += 1
        if cuota is not None:
            gan = (cuota - 1) if win else -1.0     # resultado por unidad apostada
            self.nc += 1; self.ret += gan; self.imp += 1 / cuota; self.sumc += cuota
            self.uds += gan * stake; self.stk += stake

    @property
    def yld(self):
        """yield (ROI) en % sobre lo apostado: ganancia neta / stake total"""
        return 100 * self.uds / self.stk if self.stk else None

    @property
    def equilibrio(self):
        """acierto mínimo para no perder con estas cuotas (media de 1/cuota, en %)"""
        return 100 * self.imp / self.nc if self.nc else None

    @property
    def cuota_media(self): return self.sumc / self.nc if self.nc else None

    def dinero(self):
        if self.nc < MIN_N_DINERO: return "muestra chica"
        return "GANA" if self.yld > 0 else "PIERDE"

    @property
    def n(self): return self.g + self.p

    @property
    def rate(self): return 100.0 * self.g / self.n if self.n else 0.0

    @property
    def promised(self): return self.prob / self.np if self.np else None

    @property
    def gap(self):
        pr = self.promised
        return None if pr is None else self.rate - pr

    @property
    def slack(self): return self.marg / self.mn if self.mn else None

    def veredicto(self):
        """BLOQUEADA / TOPE / OK / MUESTRA CHICA, según la tasa real (no la prometida)"""
        if self.n < MIN_N: return "muestra chica"
        low = 100 * wilson_low(self.g, self.n)
        if self.rate < 60 or low < 52: return "BLOQUEADA"
        if self.rate < 70 or (self.gap is not None and self.gap < -6): return "TOPE"
        return "OK"

    def d(self):
        return {"n": self.n, "g": self.g, "p": self.p, "tasa": round(self.rate, 1), "prometida": None if self.promised is None else round(self.promised, 1),
                "brecha": None if self.gap is None else round(self.gap, 1), "holgura_media": None if self.slack is None else round(self.slack, 2),
                "veredicto": self.veredicto(),
                "n_cuota": self.nc, "cuota_media": None if self.cuota_media is None else round(self.cuota_media, 3),
                "equilibrio": None if self.equilibrio is None else round(self.equilibrio, 1),
                "yield": None if self.yld is None else round(self.yld, 1), "unidades": round(self.uds, 2), "dinero": self.dinero()}


def cargar():
    flt = {"and": [{"property": "Decisión", "select": {"equals": "Aceptada"}},
                   {"or": [{"property": "Resultado", "select": {"equals": "Ganó"}}, {"property": "Resultado", "select": {"equals": "Perdió"}}]}]}
    rows = []
    for r in query_all(PROP_DS, flt):
        p = r["properties"]
        sel = val(p.get("Selección")) or ""
        dato = val(p.get("Dato real")) or ""
        win = val(p.get("Resultado")) == "Ganó"
        m = PAT.search(dato)
        slack = None
        d_ = direccion(sel)
        if m and d_ in ("Más", "Menos"):
            v, ln = float(m.group(1).replace(",", ".")), float(m.group(2).replace(",", "."))
            slack = (v - ln) if d_ == "Más" else (ln - v)   # >0: el dato quedó del lado correcto; el valor es cuánto sobró
        sec = val(p.get("Sección")) or "Normal"
        rows.append({"liga": liga_norm(val(p.get("Liga"))), "merc": val(p.get("Mercado")) or "Otro", "sel": sel, "dir": d_, "linea": linea(sel),
                     "alc": alcance(sel, val(p.get("Partido"))), "win": win, "prob": val(p.get("Prob. estimada (%)")),
                     "sec": sec, "fecha": (val(p.get("Fecha")) or "")[:10], "slack": slack,
                     "dep": val(p.get("Deporte")) or "", "cuota": cuota_ok(val(p.get("Cuota casa"))), "stake": STAKE.get(sec, 1.0)})
    return rows


# ---- pestaña Pruebas (25/12/2026): récord ACUMULADO de cada modelo. Misma lista cerrada que pruModel() en la app y Notion 01.
PRU_AJUSTE = "2026-12-26"   # desde aquí cuentan las versiones ajustadas (A17-A22), con la regla ya fijada
PRU_CTL = "Cobertura (control)"
PRU_BAR = "El más barato del partido"   # A23 (28/12): se cruza con los demás; un pick marcado "MÁS BARATO" cuenta en su modelo y también aquí


PRU_DOS = "Gana con 2 Goles de Ventaja"   # A24 (28/12): Betano paga si el equipo se pone 2 arriba aunque no gane; liquidar.py lo anota como "ganó por pago anticipado"


# A26 (30/12): líneas que se dan mucho (analizador/frecuentes.js). Mismos nombres que PRU_FRE en la app.
FREC = {"ALTURA": "Local de altura · Perú", "FAVORITO": "Favorito en casa · Grecia y LaLiga", "LINEA": "Línea de liga", "CLASICOS": "Clásicos · Tarjetas",
        "GRAND": "Tenis · Grand Slam", "NBA": "NBA · Puntos extra"}


def frecuente(arg):
    """modelo de línea frecuente que lleva el Argumento, o None. Misma regla que pruFre() en la app."""
    m = re.search(r"FRECUENTE\s*[·:]\s*(ALTURA PER[UÚ]|FAVORITO EN CASA|L[IÍ]NEA DE LIGA|CL[AÁ]SICOS|GRAND SLAM|NBA PUNTOS EXTRA)", arg or "")
    return FREC[m.group(1).split(" ")[0].translate(str.maketrans("ÁÍÚ", "AIU"))] if m else None


def modelo_prueba(arg, dep, merc, sel, cuota):
    """un modelo es deporte + mercado (+ cuota en goles); nunca un partido, un jugador ni un motivo de descarte"""
    a, d, m, s = (arg or "").strip(), (dep or "").lower(), (merc or "").strip().lower(), (sel or "").strip().lower()
    if re.match(r"PRUEBA\s*·\s*FRECUENTE\s*·", a, re.I) and frecuente(a): return frecuente(a)
    if re.match(r"SOMBRA NBA", a, re.I) or re.search(r"b[aá]s(quet|ket)", d):
        if re.search(r"vía CUOTA ALTA", a, re.I): return "NBA · Cuota alta"   # 31/12: etiquetas aparte, el filtro estricto no cambia
        if re.search(r"vía VARIEDAD", a, re.I): return "NBA · Variedad"
        return "NBA · jugador" if re.search(r"familia\s+JUGADOR", a, re.I) else "NBA · partido"
    if "tenis" in d: return "Tenis · favoritos"
    if re.search(r"e-?sports?", d): return "E-sports · mapas"
    if re.match(r"PRUEBA\s*·\s*COBERTURA", a, re.I): return PRU_CTL
    if re.match(r"PRUEBA\s*·\s*TENDENCIA\s*·\s*GANA CON 2 GOLES", a, re.I): return PRU_DOS
    cn = re.match(r"PRUEBA\s*·\s*(?:TENDENCIA\s*·\s*)?CONTRARIO\s+(gol|c[oó]rner)", a, re.I)
    if cn: return "Contrario · Gol del local" if cn.group(1).lower() == "gol" else "Contrario · Córners"
    if re.search(r"ESC[AÁ]NER\s*(v\d|·\s*SOMBRA)", a, re.I) or re.match(r"(PRUEBA\s*·\s*)?ESC[AÁ]NER", a, re.I): return "Escáner de valor"
    if re.search(r"c[oó]rner", m + " " + s): return "Córners"
    if "tarjeta" in m + " " + s: return "Tarjetas"
    if re.search(r"remate|tiro", m + " " + s): return "Remates"
    if m == "goles" or "ambos" in m + " " + s or re.search(r"\bgol(es)?\b", s):
        if m == "goles" and not re.match(r"(m[aá]s|menos) de", s):
            return "Goles de equipo · Menos" if "menos de" in s else "Goles de equipo · Más"
        c = cuota or 0
        return "Goles 1.22–1.29" if c and c < 1.30 else "Goles 1.56–2.00" if c >= 1.56 else "Goles 1.30–1.55"
    if re.search(r"doble|ganador|resultado|h[aá]ndicap|1x2", m) or re.search(r"\bgana\b|empate| o ", s): return "Doble oportunidad"
    return "Otros"


def es_barato(arg):
    """misma marca que pruBar() en la app"""
    return bool(re.search(r"M[ÁA]S BARATO", arg or ""))


def _k(x):
    x = "".join(ch for ch in unicodedata.normalize("NFD", x or "") if not 0x300 <= ord(ch) <= 0x36f).lower()
    return re.sub(r"[^a-z0-9]+", " ", x).strip()


def version_ajustada(modelo, arg, sel, partido, liga, cuota):
    """True/False si el pick cumple la versión ajustada de su modelo; None si el modelo no tiene. Mismas reglas que PRU_ADJ en la app."""
    c, h = cuota or 0, _k((partido or "").split(" vs ")[0])
    local = bool(h) and h[:8] in _k(sel)
    if modelo in ("NBA · partido", "NBA · jugador"): return bool(re.match(r"SOMBRA NBA v5", (arg or "").strip(), re.I))   # NBA v5: primero el acierto
    if modelo.startswith("Goles 1"):
        l = _k(liga)
        return not (re.search(r"champions league|europa|conference|\bucl\b|\buecl\b", l) or re.match(
            r"(premier league( inglaterra)?|laliga( ea sports)?( espana)?|serie a( italia)?|bundesliga( alemania)?|ligue 1.*|primeira liga.*|liga portugal( betclic)?|eredivisie.*|belgian pro.*)$", l))
    if modelo == "Goles de equipo · Menos": return local and c >= 1.30
    if modelo == "Goles de equipo · Más":
        m = re.search(r"factores (\d+)/(\d+)", arg or "")
        return bool(m) and int(m.group(2)) > 0 and int(m.group(1)) / int(m.group(2)) < 0.8 and c >= 1.30
    if modelo == "Doble oportunidad": return local and bool(re.search(r"empate|\b1x\b", sel or "", re.I))
    if modelo == "Córners": return c >= 1.30 and bool(re.search(r"CYT P_?aj", (arg or "").replace("\\", ""), re.I))
    return None


def cargar_pruebas():
    flt = {"and": [{"property": "Decisión", "select": {"equals": "Descartada"}},
                   {"or": [{"property": "Argumento", "rich_text": {"starts_with": "PRUEBA"}}, {"property": "Argumento", "rich_text": {"contains": "SOMBRA"}}]},
                   {"or": [{"property": "Resultado", "select": {"equals": "Ganó"}}, {"property": "Resultado", "select": {"equals": "Perdió"}}]}]}
    rows = []
    for r in query_all(PROP_DS, flt):
        p = r["properties"]
        cu = cuota_ok(val(p.get("Cuota casa"))) or cuota_ok(val(p.get("Cuota referencia")))
        mod = modelo_prueba(val(p.get("Argumento")), val(p.get("Deporte")), val(p.get("Mercado")), val(p.get("Selección")), cu)
        fila_ = {"modelo": mod, "aj": version_ajustada(mod, val(p.get("Argumento")), val(p.get("Selección")), val(p.get("Partido")), val(p.get("Liga")), cu),
                     "win": val(p.get("Resultado")) == "Ganó", "cuota": cu, "fecha": (val(p.get("Fecha")) or "")[:10]}
        if mod == PRU_DOS: fila_["ant"] = fila_["win"] and "pago anticipado" in (val(p.get("Dato real")) or "")
        rows.append(fila_)
        if es_barato(val(p.get("Argumento"))): rows.append(dict(fila_, modelo=PRU_BAR, aj=None))
        fr = frecuente(val(p.get("Argumento")))
        if fr and fr != mod: rows.append(dict(fila_, modelo=fr, aj=None))
    # los más baratos que SÍ se publicaron van en su propia fila (la app no los suma: están en el récord oficial)
    pub = {"and": [{"property": "Decisión", "select": {"equals": "Aceptada"}}, {"property": "Argumento", "rich_text": {"contains": "MÁS BARATO"}},
                   {"or": [{"property": "Resultado", "select": {"equals": "Ganó"}}, {"property": "Resultado", "select": {"equals": "Perdió"}}]}]}
    for r in query_all(PROP_DS, pub):
        p = r["properties"]
        rows.append({"modelo": PRU_BAR + " · publicados", "aj": None, "win": val(p.get("Resultado")) == "Ganó",
                     "cuota": cuota_ok(val(p.get("Cuota casa"))), "fecha": (val(p.get("Fecha")) or "")[:10]})
    return rows


def tabla_pruebas(rows, hoy):
    """sección 8 de CALIBRACION.md y bloque 'pruebas' de estadisticas.json (solo conteos por modelo)"""
    d7 = (hoy - dt.timedelta(days=7)).isoformat()
    corto = lambda rs: "—" if not rs else "%d-%d (%+.1fu)" % (sum(x["win"] for x in rs), sum(not x["win"] for x in rs), sum((x["cuota"] - 1 if x["win"] else -1.0) for x in rs if x["cuota"]))
    L = ["", "## 8. Modelos en prueba (acumulado)", "",
         f"Pestaña Pruebas, a 1u por pick, desde el 07/12. 'Versión ajustada' son los picks que cumplen la regla nueva de su modelo (A17–A22 de Notion 01): 'antes' es mirar hacia atrás y solo orienta; "
         f"lo que decide es 'desde {PRU_AJUSTE}', con la regla ya fijada. "
         "Error = margen de error del acierto (90 %): si la distancia al equilibrio es menor, todavía puede ser suerte. Las decisiones salen de esta tabla, no de los últimos días.", "",
         "| Modelo | n | G-P | Real | Equilibrio | Error | Unidades | Yield | Versión ajustada, antes | Versión ajustada, desde el ajuste | Últimos 7 días | Estado |", "|---|---|---|---|---|---|---|---|---|---|---|---|"]
    by, st = collections.defaultdict(list), {}
    for r in rows: by[r["modelo"]].append(r)
    c_all = agrupa([dict(r, prob=None, slack=None) for r in rows], lambda r: r["modelo"])
    for k in sorted(by, key=lambda k: -c_all[k].uds):
        c, rs = c_all[k], by[k]
        eq = c.equilibrio
        err = 164.5 * math.sqrt(max(0.0001, c.rate / 100 * (1 - c.rate / 100)) / c.n)
        dif = None if eq is None else c.rate - eq
        est = ("grupo de control" if k == PRU_CTL else "se suma con las pruebas" if k.endswith("· publicados") else f"midiendo {c.n}/30" if c.n < 30 else "sin cuota" if dif is None else
               "supera (fuera del error)" if dif >= max(2, err) else "supera, puede ser suerte" if dif >= 2 else "PIERDE (fuera del error)" if dif <= -err else "no supera")
        L.append(f"| {k} | {c.n} | {c.g}-{c.p} | {c.rate:.0f}% | {'' if eq is None else f'{eq:.0f}%'} | {f"±{err:.0f}" if c.n >= 10 else "—"} | {c.uds:+.1f} | {'' if c.yld is None else f'{c.yld:+.1f}%'} | "
                 f"{corto([x for x in rs if x.get('aj') and x['fecha'] < PRU_AJUSTE])} | {corto([x for x in rs if x.get('aj') and x['fecha'] >= PRU_AJUSTE])} | {corto([x for x in rs if x['fecha'] >= d7])} | {est} |")
        st[k] = {"n": c.n, "g": c.g, "p": c.p, "tasa": round(c.rate, 1), "equilibrio": None if eq is None else round(eq, 1), "unidades": round(c.uds, 2), "estado": est}
    dos = by.get(PRU_DOS)
    if dos:   # el récord de este modelo, con y sin la oferta, para que nada se infle
        ant = sum(bool(x.get("ant")) for x in dos)
        L += ["", f"{PRU_DOS}: {ant} de sus ganados fueron por pago anticipado (iba 2 arriba y no ganó el partido). Sin la oferta su récord sería {corto([dict(x, win=x['win'] and not x.get('ant')) for x in dos])}."]
        st[PRU_DOS]["pago_anticipado"] = ant
    return L, st


def agrupa(rows, keyf):
    c = collections.defaultdict(Cell)
    for r in rows: c[keyf(r)].add(r["win"], r["prob"], r["slack"], r.get("cuota"), r.get("stake", 1.0))
    return c


def fila(k, c, ncols=1):
    pr = "" if c.promised is None else f"{c.promised:.0f}%"
    gp = "" if c.gap is None else f"{c.gap:+.0f}"
    sl = "" if c.slack is None else f"{c.slack:+.1f}"
    cu = "" if c.cuota_media is None else f"{c.cuota_media:.2f}"
    eq = "" if c.equilibrio is None else f"{c.equilibrio:.0f}%"
    yl = "" if c.yld is None else f"{c.yld:+.1f}% ({c.uds:+.1f}u)"
    return f"| {k} | {c.n} | {c.g}-{c.p} | {c.rate:.0f}% | {pr} | {gp} | {sl} | {c.veredicto()} | {cu} | {eq} | {yl} | {c.dinero()} |"


HEAD = ("| Celda | n | G-P | Real | Prometido | Brecha | Holgura media | Veredicto | Cuota media | Equilibrio | Yield (unidades) | Dinero |\n"
        "|---|---|---|---|---|---|---|---|---|---|---|---|")


def escribe(nombre, texto):
    if DRY:
        print(f"--- {nombre} ({len(texto)} caracteres)"); print(texto[:1500]); return
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, nombre), "w", encoding="utf-8") as f: f.write(texto)


def main():
    rows = cargar()
    hoy = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=5)).date()
    corte = (hoy - dt.timedelta(days=DAYS_RECENT)).isoformat()
    futbol = [r for r in rows if r["dep"] == "Fútbol"]
    rec = [r for r in rows if r["fecha"] >= corte]
    tot = agrupa(rows, lambda r: "todo")["todo"]
    stat = {"actualizado": hoy.isoformat(), "total": tot.d()}

    L = [f"# Calibración real (actualizada {hoy.isoformat()}, hora de Lima)",
         "",
         f"Todos los picks publicados y resueltos (sin nulos): {tot.n}, acierto real {tot.rate:.1f}% con {tot.promised:.1f}% prometido (brecha {tot.gap:+.1f}). "
         + (f"Dinero ({tot.nc} con cuota): cuota media {tot.cuota_media:.2f}, equilibrio {tot.equilibrio:.1f}%, yield {tot.yld:+.1f}% ({tot.uds:+.1f} u). " if tot.nc else "") +
         "Holgura media = cuánto sobró el dato real respecto de la línea del lado elegido (positiva: el pick cayó holgado; cerca de 0: los resultados se pegan a la línea).",
         "",
         f"## Cómo se usa (obligatorio para las tareas de análisis)",
         f"1. Antes de proponer un pick, buscar su celda (mercado + dirección, y su liga) en las tablas de abajo.",
         f"2. Con n ≥ {MIN_N}, la probabilidad que se publica es MÍNIMO(conservadora calculada, tasa real de la celda − 2). La tasa real de la celda manda sobre el modelo.",
         "3. Celda BLOQUEADA (tasa real < 60% o límite inferior < 52%): no se publica ese mercado en esa dirección en esa liga hasta que la tabla la recupere.",
         "4. Celda TOPE: se puede publicar solo si, tras aplicar el tope, la conservadora sigue ≥ 72% y la cuota mínima sigue cumpliéndose.",
         "5. Líneas: en totales (córners, goles, tarjetas, tiros) el resultado se pega a la línea más de lo que dicen las muestras; exigir holgura real entre el promedio cruzado (local en casa × visitante fuera) y la línea, de la dirección que se elija. Ver reglas del cerebro.",
         ""]

    # por mercado x dirección
    cm = agrupa(rows, lambda r: (r["merc"], r["dir"]))
    L += ["## 1. Mercado y dirección (todas las ligas)", "", HEAD]
    stat["mercado_dir"] = {}
    for k in sorted(cm, key=lambda k: -cm[k].n):
        if cm[k].n >= 8:
            L.append(fila(f"{k[0]} · {k[1]}", cm[k])); stat["mercado_dir"][f"{k[0]}|{k[1]}"] = cm[k].d()

    # por línea (totales de fútbol)
    cl = agrupa([r for r in futbol if r["linea"] is not None and r["dir"] in ("Más", "Menos") and r["alc"] == "Total"],
                lambda r: (r["merc"], r["dir"], r["linea"]))
    L += ["", "## 2. Línea exacta (totales del partido, fútbol)", "", HEAD]
    stat["linea"] = {}
    for k in sorted(cl, key=lambda k: (k[0], k[1], k[2])):
        if cl[k].n >= 8:
            L.append(fila(f"{k[0]} · {k[1]} {k[2]:g}", cl[k])); stat["linea"][f"{k[0]}|{k[1]}|{k[2]:g}"] = cl[k].d()

    # mercado x dirección x alcance
    ca = agrupa([r for r in futbol if r["dir"] in ("Más", "Menos")], lambda r: (r["merc"], r["alc"], r["dir"]))
    L += ["", "## 3. Total del partido vs un equipo (fútbol)", "", HEAD]
    for k in sorted(ca, key=lambda k: -ca[k].n):
        if ca[k].n >= 8: L.append(fila(f"{k[0]} · {k[1]} · {k[2]}", ca[k]))

    # liga x mercado x dirección
    cg = agrupa(futbol, lambda r: (r["liga"], r["merc"], r["dir"]))
    cgl = agrupa(rows, lambda r: r["liga"])
    L += ["", f"## 4. Liga × mercado × dirección (n ≥ 8)", "", HEAD]
    stat["liga_mercado_dir"] = {}
    for k in sorted(cg, key=lambda k: (k[0], -cg[k].n)):
        if cg[k].n >= 8:
            L.append(fila(f"{k[0]} · {k[1]} · {k[2]}", cg[k])); stat["liga_mercado_dir"][f"{k[0]}|{k[1]}|{k[2]}"] = cg[k].d()

    # probabilidad prometida
    def cubo(r):
        pr = r["prob"]
        if pr is None: return "sin dato"
        return "<72" if pr < 72 else "72-74.9" if pr < 75 else "75-77.9" if pr < 78 else "78-79.9" if pr < 80 else "80+"
    cp = agrupa(rows, lambda r: cubo(r))
    L += ["", "## 5. Probabilidad prometida vs acierto real", "", HEAD]
    for k in ("<72", "72-74.9", "75-77.9", "78-79.9", "80+", "sin dato"):
        if k in cp and cp[k].n: L.append(fila(f"prometida {k}", cp[k]))
    cs = agrupa(rows, lambda r: r["sec"])
    L += ["", "## 6. Sección", "", HEAD] + [fila(k, cs[k]) for k in sorted(cs)]
    stat["seccion"] = {k: cs[k].d() for k in sorted(cs)}

    # dinero por rango de cuota y sección (equilibrio = 1/cuota: lo mínimo que hay que acertar para no perder)
    def rango(r):
        c = r.get("cuota")
        if c is None: return None
        for tope, et in ((1.30, "1.22-1.29"), (1.40, "1.30-1.39"), (1.50, "1.40-1.49"), (1.56, "1.50-1.55"), (1.66, "1.56-1.65"), (1.81, "1.66-1.80")):
            if c < tope: return et
        return "1.81+"
    cc = agrupa([r for r in rows if rango(r)], lambda r: (r["sec"], rango(r)))
    L += ["", "## 6b. Dinero por rango de cuota (yield = ganancia neta / lo apostado; Normal 1u, Valor 0.5u)", "",
          f"Una celda GANA o PIERDE solo con {MIN_N_DINERO}+ picks con cuota. Si el acierto real no supera el equilibrio, la celda pierde dinero aunque acierte mucho.", "", HEAD]
    stat["cuota"] = {}
    for k in sorted(cc):
        L.append(fila(f"{k[0]} · cuota {k[1]}", cc[k])); stat["cuota"][f"{k[0]}|{k[1]}"] = cc[k].d()
    crc = agrupa(rec, lambda r: (r["merc"], r["dir"]))
    L += ["", f"## 7. Últimos {DAYS_RECENT} días (mercado y dirección, n ≥ 8)", "", HEAD]
    for k in sorted(crc, key=lambda k: -crc[k].n):
        if crc[k].n >= 8: L.append(fila(f"{k[0]} · {k[1]}", crc[k]))
    try:                       # si Pruebas fallara, el resto de la calibración sale igual
        pru, stat["pruebas"] = tabla_pruebas(cargar_pruebas(), hoy)
        L += pru
    except Exception as e:
        print("AVISO: sin tabla de Pruebas:", e)
    escribe("CALIBRACION.md", "\n".join(L) + "\n")

    # LIGAS.md
    LG = [f"# Perfil por liga (actualizado {hoy.isoformat()})", "",
          "Orden: de menor a mayor acierto real (las ligas de arriba son las que más cuidado piden). n = picks resueltos (sin nulos).", "",
          "| Liga | n | Real | Prometido | Brecha | Peor celda (mercado · dirección) | Mejor celda |", "|---|---|---|---|---|---|---|"]
    stat["ligas"] = {}
    for lg in sorted(cgl, key=lambda l: cgl[l].rate):
        c = cgl[lg]
        if c.n < 12: continue
        cel = [(k, v) for k, v in cg.items() if k[0] == lg and v.n >= 6]
        peor = min(cel, key=lambda kv: kv[1].rate) if cel else None
        mejor = max(cel, key=lambda kv: kv[1].rate) if cel else None
        f = lambda kv: "" if kv is None else f"{kv[0][1]} · {kv[0][2]} ({kv[1].g}-{kv[1].p}, {kv[1].rate:.0f}%)"
        LG.append(f"| {lg} | {c.n} | {c.rate:.0f}% | {c.promised:.0f}% | {c.gap:+.0f} | {f(peor)} | {f(mejor)} |")
        stat["ligas"][lg] = c.d()
    escribe("LIGAS.md", "\n".join(LG) + "\n")
    escribe("estadisticas.json", json.dumps(stat, ensure_ascii=False, indent=1) + "\n")
    print(f"Cerebro actualizado: {tot.n} picks resueltos, {tot.rate:.1f}% real; {len(stat['mercado_dir'])} mercados, {len(stat['ligas'])} ligas")


if __name__ == "__main__":
    main()
