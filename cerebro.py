#!/usr/bin/env python3
"""CEREBRO de Libra: calibración REAL del historial de Propuestas Claude, recalculada solo cada día.
Lee todos los picks publicados (Decisión = Aceptada) ya resueltos (Ganó / Perdió; los Nulos no cuentan) y escribe en cerebro/:
  CALIBRACION.md  tabla de acierto real vs probabilidad prometida por mercado, dirección, línea, liga y sección, con veredicto por celda
  LIGAS.md        perfil de cada liga (acierto por mercado y dirección, desde cuántos picks, qué evitar)
  estadisticas.json  los mismos números para máquinas
No lleva nombres de partidos ni de jugadores (el repositorio es público): solo ligas, mercados, líneas y conteos.
Env: NOTION_TOKEN. DRY=1 imprime sin escribir archivos."""
import collections, datetime as dt, json, math, os, re, time, urllib.error, urllib.request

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


class Cell:
    __slots__ = ("g", "p", "prob", "np", "marg", "mn")

    def __init__(self):
        self.g = self.p = self.np = self.mn = 0
        self.prob = 0.0
        self.marg = 0.0

    def add(self, win, prob, slack):
        if win: self.g += 1
        else: self.p += 1
        if prob is not None: self.prob += prob; self.np += 1
        if slack is not None: self.marg += slack; self.mn += 1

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
                "veredicto": self.veredicto()}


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
        rows.append({"liga": liga_norm(val(p.get("Liga"))), "merc": val(p.get("Mercado")) or "Otro", "sel": sel, "dir": d_, "linea": linea(sel),
                     "alc": alcance(sel, val(p.get("Partido"))), "win": win, "prob": val(p.get("Prob. estimada (%)")),
                     "sec": val(p.get("Sección")) or "Normal", "fecha": (val(p.get("Fecha")) or "")[:10], "slack": slack,
                     "dep": val(p.get("Deporte")) or ""})
    return rows


def agrupa(rows, keyf):
    c = collections.defaultdict(Cell)
    for r in rows: c[keyf(r)].add(r["win"], r["prob"], r["slack"])
    return c


def fila(k, c, ncols=1):
    pr = "" if c.promised is None else f"{c.promised:.0f}%"
    gp = "" if c.gap is None else f"{c.gap:+.0f}"
    sl = "" if c.slack is None else f"{c.slack:+.1f}"
    return f"| {k} | {c.n} | {c.g}-{c.p} | {c.rate:.0f}% | {pr} | {gp} | {sl} | {c.veredicto()} |"


HEAD = "| Celda | n | G-P | Real | Prometido | Brecha | Holgura media | Veredicto |\n|---|---|---|---|---|---|---|---|"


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
    crc = agrupa(rec, lambda r: (r["merc"], r["dir"]))
    L += ["", f"## 7. Últimos {DAYS_RECENT} días (mercado y dirección, n ≥ 8)", "", HEAD]
    for k in sorted(crc, key=lambda k: -crc[k].n):
        if crc[k].n >= 8: L.append(fila(f"{k[0]} · {k[1]}", crc[k]))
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
