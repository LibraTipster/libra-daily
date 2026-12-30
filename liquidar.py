#!/usr/bin/env python3
"""Liquidación AUTOMÁTICA de picks de Libra.
Lee las propuestas con Resultado = Pendiente en Notion, busca el resultado real (ESPN) de los partidos
terminados, evalúa la selección y escribe Ganó / Perdió / Nulo + el dato real, en Propuestas Claude y en Picks de Claude.
Solo liquida partidos TERMINADOS. Si el dato no es verificable (las partes no cuadran con el total) no liquida y lo deja anotado.
Env: NOTION_TOKEN. Opcionales: DRY=1 (no escribe), DAYS_BACK (por defecto 14)."""
import functools, datetime as dt, difflib, json, os, re, sys, time, unicodedata, urllib.error, urllib.request

PROP_DS = "3355f707-917c-48ef-b5bc-0fe8c66fcd89"
LEDGER_DS = "35554701-4df3-4a2c-942b-f25654585ead"
MIS_DS = "3000f12d-6ac2-4e9e-9c44-bf46b2e50701"  # Picks Libra (los picks propios, Origen = Mío)
TOKEN = os.environ["NOTION_TOKEN"]
DRY = os.environ.get("DRY") == "1"
DAYS_BACK = int(os.environ.get("DAYS_BACK", "14"))
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36", "Accept": "application/json"}
LOG = []


def log(*a):
    s = " ".join(str(x) for x in a)
    LOG.append(s)
    print(s, flush=True)


# ---------------------------------------------------------------- Notion
def notion(method, path, body=None):
    for i in range(4):
        req = urllib.request.Request("https://api.notion.com/v1/" + path, method=method,
                                     data=json.dumps(body).encode() if body is not None else None,
                                     headers={"Authorization": "Bearer " + TOKEN, "Notion-Version": "2025-09-03", "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:300]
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


def txt(p):
    if not p: return ""
    t = p["type"]; x = p.get(t)
    if t in ("title", "rich_text"): return "".join(s.get("plain_text", "") for s in x)
    if t in ("select", "status"): return x["name"] if x else ""
    if t == "url": return x or ""
    if t == "date": return (x or {}).get("start") or ""
    if t == "number": return x
    return ""


def rt(s):
    return [{"type": "text", "text": {"content": s[:1900]}}]


# ---------------------------------------------------------------- utilidades de nombres
_TR = str.maketrans({"ø": "o", "æ": "ae", "ð": "d", "þ": "th", "ł": "l", "đ": "d", "ß": "ss", "œ": "oe"})
ALIAS = {"basilea": "basel", "grasshoppers": "grasshopper", "copenhagen": "kobenhavn", "copenhague": "kobenhavn", "friburgo": "freiburg", "hamkam": "hamarkameratene", "internazionale": "inter", "munchen": "munich", "koln": "cologne", "psg": "paris saint germain",
         "man": "manchester", "utd": "united", "sporting cp": "sporting", "malmo ff": "malmo", "gothenburg": "goteborg",
         "spurs": "tottenham", "wolves": "wolverhampton", "sheffield utd": "sheffield united",
         "belgica": "belgium", "italia": "italy", "paises bajos": "netherlands", "holanda": "netherlands", "alemania": "germany",
         "suiza": "switzerland", "escocia": "scotland", "croacia": "croatia", "republica checa": "czech republic", "chequia": "czech republic",
         "czechia": "czech republic", "chipre": "cyprus", "letonia": "latvia", "bielorrusia": "belarus", "finlandia": "finland",
         "espana": "spain", "inglaterra": "england", "francia": "france", "turquia": "turkey", "turkiye": "turkey",
         "islas feroe": "faroe islands", "moldavia": "moldova", "kazajistan": "kazakhstan", "eslovaquia": "slovakia", "islandia": "iceland",
         "luxemburgo": "luxembourg", "lituania": "lithuania", "ucrania": "ukraine", "hungria": "hungary", "irlanda del norte": "northern ireland",
         "republica de irlanda": "ireland", "republic of ireland": "ireland", "irlanda": "ireland", "gales": "wales", "polonia": "poland",
         "suecia": "sweden", "dinamarca": "denmark", "noruega": "norway", "rumania": "romania", "grecia": "greece", "eslovenia": "slovenia",
         "macedonia del norte": "north macedonia", "azerbaiyan": "azerbaijan", "bosnia y herzegovina": "bosnia herzegovina",
         "bosnia and herzegovina": "bosnia herzegovina",
         "athletic bilbao": "athletic club", "athletic de bilbao": "athletic club", "betis balompie": "betis",
         "aarhus gf": "agf", "aarhus": "agf", "estrella roja": "red star belgrade", "crvena zvezda": "red star belgrade"}


@functools.lru_cache(None)
def norm(s):
    s = (s or "").lower().translate(_TR)
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    s = re.sub(r"[^a-z0-9. ]+", " ", s)
    s = re.sub(r"(?<!\d)\.|\.(?!\d)", " ", s)
    s = " " + re.sub(r"\s+", " ", s).strip() + " "
    for k, v in ALIAS.items():
        s = s.replace(" " + k + " ", " " + v + " ")
    return s.strip()


STOP = {"fc", "cf", "ac", "as", "sc", "cd", "ca", "us", "ud", "rc", "sv", "fk", "bk", "if", "afc", "club", "de", "the", "real", "sporting",
        "atletico", "athletic", "united", "city", "sp", "go", "ce", "al", "mg", "la", "el", "los", "del", "y", "vs", "sk", "ff", "cp", "sad", "ik", "fodbold",
        "stockholm", "town", "rovers", "wanderers", "county", "borussia", "deportivo", "atletica", "calcio", "futbol", "football", "kv", "krc", "rsc", "ssc"}
RES = re.compile(r"\b(ii|iii|b|u17|u18|u19|u20|u21|u23|jong|reserves?|youth|women|w|res)\b")


@functools.lru_cache(None)
def is_res(n):
    return bool(RES.search(norm(n)))


def words(n):
    return [w for w in RES.sub(" ", norm(n)).split() if w]


def toks(name):
    return [w for w in words(name) if len(w) >= 3 and w not in STOP]


@functools.lru_cache(None)
def sim(a, b):
    if is_res(a) != is_res(b): return 0.0
    ta, tb = set(toks(a)), set(toks(b))
    s1 = 0.0
    if ta and tb:
        com = {x for x in ta if any(x == y or (len(x) >= 5 and len(y) >= 5 and (x in y or y in x)) for y in tb)}
        s1 = len(com) / min(len(ta), len(tb))
    wa, wb = words(a), words(b)
    s3 = 0.0
    if wa and wb:
        sh, lo = (wa, wb) if len(wa) <= len(wb) else (wb, wa)
        if all(lo[i].startswith(sh[i]) for i in range(len(sh))): s3 = 0.9
    s2 = difflib.SequenceMatcher(None, norm(a), norm(b)).ratio()
    return max(s1, s3, s2 if s2 >= 0.78 else 0)


def http(url):
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                return json.loads(r.read().decode())
        except Exception as e:
            err = e
            time.sleep(1.5 * (i + 1))
    log("  ! no se pudo leer", url[:110], str(err)[:80])
    return None


# ---------------------------------------------------------------- selección -> regla
AFIJOS = {"fc", "cf", "ac", "sc", "cd", "fk", "sv", "afc", "sk", "ssc", "de", "of", "the", "la", "el", "los", "del", "y"}

# palabras del mercado que también pueden estar en un nombre: "remates a puerta" con "Deportivo de A Coruña", "al arco" con "Al-Khaleej"
MERCADO = set("a al en e o u no si por mas menos total totales gol goles tiro tiros remate remates puerta arco tiempo primer primera segundo segunda mitad equipo equipos ambos anotan partido corners tarjetas faltas".split())


def equipos(partido):
    """"A vs B" (o "A – B", como en filas de noviembre) -> (A, B); None si no hay dos equipos."""
    p = re.split(r"\s+vs\.?\s+", partido or "", maxsplit=1, flags=re.I)
    if len(p) != 2: p = re.split(r"\s+[–—-]\s+", partido or "")
    return (p[0].strip(), p[1].strip()) if len(p) == 2 and p[0].strip() and p[1].strip() else None


def mismo_equipo(a, b):
    """Mismo nombre completo (sin afijos como FC o SC). "Real Madrid Castilla" y "Atlético Madrid" NO lo son."""
    x, y = [w for w in words(a) if w not in AFIJOS], [w for w in words(b) if w not in AFIJOS]
    return bool(x) and x == y and is_res(a) == is_res(b)


def lado(n, home, away):
    """¿De qué equipo habla la selección? 'home', 'away', '' (de ninguno) o '?' (no se puede saber: no se liquida).
    Compara palabras enteras: "ham" de West Ham no está en "birmingham". Si los dos equipos comparten palabra
    (Hapoel, Zagreb, Paris), decide la palabra que solo tiene uno de ellos."""
    N = n.split()
    def hit(w): return any(x == w or (len(w) >= 5 and x.startswith(w)) for x in N)
    H, A = ({w for w in words(x) if w not in AFIJOS and w not in MERCADO and not w.isdigit()} for x in (home, away))
    h, a = sum(hit(w) for w in H - A), sum(hit(w) for w in A - H)
    if h and not a: return "home"
    if a and not h: return "away"
    if h and a: return "home" if h / len(H - A) > a / len(A - H) else "away" if a / len(A - H) > h / len(H - A) else "?"
    return "?" if any(hit(w) for w in H & A) else ""


def parse(sel, home, away):
    n = norm(sel); r = {}
    if re.search(r"ambos anotan|btts|ambos equipos", n): r["stat"] = "btts"
    elif re.search(r"corner", n): r["stat"] = "corners"
    elif re.search(r"tarjeta", n): r["stat"] = "cards"
    elif re.search(r"offside|fuera de juego|fueras de juego", n): r["stat"] = "offsides"
    elif re.search(r"falta", n): r["stat"] = "fouls"
    elif re.search(r"a puerta|al arco|on target", n): r["stat"] = "sot"
    elif re.search(r"remate|tiro", n): r["stat"] = "shots"
    elif re.search(r"gol|anota", n): r["stat"] = "goals"
    else: r["stat"] = "?"
    if re.search(r"primer tiempo|1 er|1er|1t|primera mitad|1st half|1 tiempo|primer t", n): r["per"] = "FH"
    elif re.search(r"segundo tiempo|2 o tiempo|2o tiempo|2t|segunda mitad|2 do|2do|2 tiempo", n): r["per"] = "SH"
    else: r["per"] = "All"
    # "al menos N" / "como mínimo N" = Más de N-0.5 (no es "Menos de N")
    m0 = re.search(r"(?:al menos|como minimo|minimo)\s*(\d+)(?![.\d])", n)
    m = None if m0 else re.search(r"(mas|menos)\s*(?:de\s*)?(\d+(?:\.\d)?)", n)
    if m0:
        r["dir"] = "mas"; r["line"] = int(m0.group(1)) - 0.5
    elif m:
        r["dir"] = m.group(1); r["line"] = float(m.group(2))
    else:
        m2 = re.search(r"(\d+\.\d)", n)
        if m2:
            r["line"] = float(m2.group(1))
            if re.search(r"mas", n): r["dir"] = "mas"
            elif re.search(r"menos", n): r["dir"] = "menos"
    if "anota" in n and "line" not in r:
        r["dir"] = "mas"; r["line"] = 0.5
    r["scope"] = {"home": "home", "away": "away", "?": "?"}.get(lado(n, home, away), "tot")
    if r["scope"] == "tot" and re.match(r"(?!mas |menos |ambos |ambas |total|partido|goles|corners|tarjetas|remates|tiros|faltas|fueras |offsides|over |under |al |en |hay |habra |primer|segund|1 |2 |1t|2t|1er|2do|gol )[a-z]", n):
        r["scope"] = "?"   # empieza por un nombre que no es de ninguno de los dos: mejor no liquidar que contar el partido entero
    return r


def verdict(v, r):
    if v == r["line"]: return "Nulo"
    if r["dir"] == "mas": return "Ganó" if v > r["line"] else "Perdió"
    return "Ganó" if v < r["line"] else "Perdió"


# ---------------------------------------------------------------- fútbol (ESPN)
_sb = {}


def scoreboard(d):
    k = d.strftime("%Y%m%d")
    if k not in _sb:
        j = http(f"https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates={k}&limit=1000")
        _sb[k] = (j or {}).get("events", [])
    return _sb[k]


def ev_names(e):
    return [c["team"].get("displayName", "") for c in e["competitions"][0]["competitors"]]


def find_event(home, away, d, hora=""):
    evs = []
    for off in (0, 1, -1):
        evs += scoreboard(d + dt.timedelta(days=off))
    exp = None
    mh = re.match(r"\s*(\d{1,2}):(\d{2})\s*([ap]?)", (hora or "").lower())
    if mh and int(mh.group(1)) < 24:
        hh = int(mh.group(1))
        if mh.group(3): hh = hh % 12 + (12 if mh.group(3) == "p" else 0)   # "3:00PM" son las 15:00 (filas de inicios de noviembre)
        exp = dt.datetime.combine(d, dt.time(hh, int(mh.group(2))), tzinfo=dt.timezone.utc) + dt.timedelta(hours=5)
    best, anchor, otra = None, [], []
    for e in evs:
        names = ev_names(e)
        if len(names) != 2: continue
        gap = None
        if exp is not None:
            try: gap = abs((dt.datetime.fromisoformat(e["date"].replace("Z", "+00:00")) - exp).total_seconds())
            except Exception: gap = None
            if gap is None or gap > 3 * 3600:
                dr_, iv_ = min(sim(home, names[0]), sim(away, names[1])), min(sim(home, names[1]), sim(away, names[0]))
                if max(dr_, iv_) >= 0.8: otra.append((max(dr_, iv_), e, iv_ > dr_))
                continue
        s_direct = min(sim(home, names[0]), sim(away, names[1]))
        s_swap = min(sim(home, names[1]), sim(away, names[0]))
        s = max(s_direct, s_swap)
        if s >= 0.5 and (best is None or s > best[0]):
            best = (s, e, s_swap > s_direct)
        else:
            h = max(sim(home, names[0]), sim(home, names[1])); a = max(sim(away, names[0]), sim(away, names[1]))
            # ancla: vale si UNO de los dos equipos es exactamente el mismo a la misma hora (25/12: con "Madrid" en común tomó otro partido)
            if any(mismo_equipo(x, y) for x in (home, away) for y in names) and gap is not None and gap <= 1200:
                anchor.append((e, sim(home, names[1]) > sim(home, names[0]) if h >= a else sim(away, names[0]) > sim(away, names[1])))
    if best: return best
    if len(anchor) == 1:
        log("  (ancla) usada")
        return (0.85, anchor[0][0], anchor[0][1])
    if len(otra) == 1: return otra[0]   # los dos equipos casi idénticos, a otra hora o un día al lado: mismo partido
    return None


_det = {}


def detail(eid):
    if eid not in _det:
        _det[eid] = http(f"https://site.web.api.espn.com/apis/site/v2/sports/soccer/all/summary?event={eid}")
    return _det[eid]


def stat_of(team_stats, name):
    for s in team_stats:
        if s.get("name") == name:
            try: return int(float(s.get("displayValue") or 0))
            except Exception: return 0
    return 0


def minute_of(c):
    m = re.match(r"(\d+)", (c.get("time") or {}).get("displayValue", "") or "")
    return int(m.group(1)) if m else None


def build_match(ev, summ, home, away):
    """Devuelve dict por lado (0 = local del pick, 1 = visitante del pick) para All/FH/SH, con verificación."""
    hdr = summ["header"]["competitions"][0]["competitors"]
    # índice ESPN de cada lado del pick
    names = [c["team"].get("displayName", "") for c in hdr]
    idx = [1, 0] if min(sim(home, names[1]), sim(away, names[0])) > min(sim(home, names[0]), sim(away, names[1])) else [0, 1]
    box = {}
    for t in summ["boxscore"]["teams"]:
        box[str(t["team"]["id"])] = t["statistics"]
    # los competitors del header traen 'id' del equipo
    teams = []
    for k in range(2):
        e = hdr[idx[k]]
        tid = str(e.get("id") or e["team"]["id"])
        st = box.get(tid) or box.get(str(e["team"]["id"])) or []
        teams.append({"name": names[idx[k]], "tid": tid, "st": st, "score": int(float(e.get("score") or 0)),
                      "ls": [int(float(x.get("displayValue") or 0)) for x in (e.get("linescores") or [])]})
    m = {"fin": ev["competitions"][0]["status"]["type"].get("completed", False), "teams": teams, "ok": {}}
    # totales del box
    key = {"corners": "wonCorners", "shots": "totalShots", "sot": "shotsOnTarget", "offsides": "offsides", "fouls": "foulsCommitted",
           "yellow": "yellowCards", "red": "redCards"}
    tot = {s: [stat_of(teams[k]["st"], key[s]) for k in range(2)] for s in key}
    per = {s: {"FH": [0, 0], "SH": [0, 0]} for s in key}
    # comentario minuto a minuto -> mitades
    half, dobles = 1, [0, 0]
    for c in sorted(summ.get("commentary") or [], key=lambda c: c.get("sequence", 0)):
        t = c.get("text") or ""
        pn = ((c.get("play") or {}).get("period") or {}).get("number")
        if re.match(r"Second Half begins", t): half = 2
        elif re.match(r"First Half ends|Match ends|Half Time", t) and half == 1 and pn == 2: half = 2
        h = pn if pn in (1, 2) else half
        h = "FH" if h == 1 else "SH"
        def side(name):
            if not name: return None
            best = [sim(name, teams[0]["name"]), sim(name, teams[1]["name"])]
            if max(best) < 0.5: return None
            return 0 if best[0] >= best[1] else 1
        mm = re.match(r"Corner, ([^.]+)\.", t)
        if mm:
            s = side(mm.group(1))   # 28/12/2026: si ESPN escribe otro nombre ("FC Köln" / "FC Cologne") no se cuenta; antes daba error y el pick quedaba pendiente
            if s is not None: per["corners"][h][s] += 1
            continue
        mm = re.match(r"Offside, ([^.]+)\.", t)
        if mm:
            s = side(mm.group(1))
            if s is not None: per["offsides"][h][s] += 1
            continue
        pm = re.search(r"\(([^)]+)\)", t)
        s = side(pm.group(1)) if pm else None
        if s is None: continue
        if re.match(r"Foul by", t): per["fouls"][h][s] += 1
        elif "is shown the yellow card" in t: per["yellow"][h][s] += 1
        elif "is shown the red card" in t: per["red"][h][s] += 1
        elif t.startswith("Second yellow card to"): per["red"][h][s] += 1; dobles[s] += 1
        elif re.match(r"Attempt (saved|missed|blocked)", t) or re.match(r"Goal!", t) or re.match(r"Penalty - Scored", t) or re.match(r"Attempt", t):
            per["shots"][h][s] += 1
            if t.startswith("Attempt saved") or t.startswith("Goal!") or t.startswith("Penalty - Scored"): per["sot"][h][s] += 1
    # Doble amarilla (28/12/2026): Betano paga 1 por la primera amarilla y 2 por la roja (3 en total); ESPN quita esa primera amarilla
    # del total. Se devuelve solo si el minuto a minuto lo confirma (amarillas contadas = total de ESPN + dobles).
    for k in range(2):
        if dobles[k] and per["yellow"]["FH"][k] + per["yellow"]["SH"][k] == tot["yellow"][k] + dobles[k]: tot["yellow"][k] += dobles[k]
    m["tot"], m["per"] = tot, per
    # ESPN escribe 0-0 cuando NO tiene la estadística (25/12/2026: dos picks de córners salieron "0 vs 7.5"). Eso no es un cero real.
    hay = {x.get("name") for k in range(2) for x in teams[k]["st"]}
    falta = {s for s in key if key[s] not in hay}
    falta |= {s for s in ("corners", "shots", "fouls") if tot[s] == [0, 0]}
    if "shots" in falta and "corners" in falta: falta |= set(key)
    m["missing"] = falta
    # verificación: mitades suman el total
    for s in key:
        okk = all(per[s]["FH"][k] + per[s]["SH"][k] == tot[s][k] for k in range(2))
        m["ok"][s] = okk
    # goles por mitad (linescores) verificados contra marcador
    g_ok = all(len(teams[k]["ls"]) >= 2 and sum(teams[k]["ls"][:2]) == teams[k]["score"] for k in range(2))
    m["ok"]["goals"] = g_ok
    return m


def football_value(m, r):
    """(valor, texto, verificado)"""
    st, per, sc = r["stat"], r["per"], r["scope"]
    T = m["teams"]
    def pick(a):
        return a[0] + a[1] if sc == "tot" else a[0] if sc == "home" else a[1]
    if st == "goals":
        if per == "All": v = pick([T[0]["score"], T[1]["score"]]); return v, f"goles {T[0]['score']}-{T[1]['score']}", True
        i = 0 if per == "FH" else 1
        g = [T[0]["ls"][i] if len(T[0]["ls"]) > i else 0, T[1]["ls"][i] if len(T[1]["ls"]) > i else 0]
        return pick(g), f"goles {'1T' if i == 0 else '2T'} {g[0]}-{g[1]}", m["ok"]["goals"]
    if st == "cards":
        def c(k, p):
            if p == "All": return m["tot"]["yellow"][k] + 2 * m["tot"]["red"][k]
            return m["per"]["yellow"][p][k] + 2 * m["per"]["red"][p][k]
        a = [c(0, per), c(1, per)]
        okk = True if per == "All" else (m["ok"]["yellow"] and m["ok"]["red"])
        return pick(a), f"tarjetas {a[0]}-{a[1]} (amarillas+2×rojas)", okk
    key = {"corners": "corners", "shots": "shots", "sot": "sot", "offsides": "offsides", "fouls": "fouls"}.get(st)
    if not key: return None, "", False
    a = m["tot"][key] if per == "All" else m["per"][key][per]
    okk = True if per == "All" else m["ok"][key]
    label = {"corners": "córners", "shots": "remates", "sot": "remates a puerta", "offsides": "fueras de juego", "fouls": "faltas"}[key]
    pl = "" if per == "All" else (" 1T" if per == "FH" else " 2T")
    return pick(a), f"{label}{pl} {a[0]}-{a[1]}", okk



# ---------------------------------------------------------------- respaldo: FotMob (cubre ligas que ESPN no tiene: Suiza, Chipre, etc.)
_fm = {}
FM_KEYS = {"corners": "corners", "shots": "total_shots", "sot": "ShotsOnTarget", "offsides": "Offsides", "fouls": "fouls",
           "yellow": "yellow_cards", "red": "red_cards"}


def fm_matches(d):
    k = d.strftime("%Y%m%d")
    if k not in _fm:
        j = http(f"https://www.fotmob.com/api/data/matches?date={k}&timezone=America%2FBogota&ccode3=COL")
        out = []
        for l in (j or {}).get("leagues", []) or []:
            for m in l.get("matches", []) or []:
                out.append(m)
        _fm[k] = out
    return _fm[k]


def fm_find(home, away, d, hora=""):
    ms = []
    for off in (0, 1, -1):
        ms += fm_matches(d + dt.timedelta(days=off))
    exp = None
    mh = re.match(r"\s*(\d{1,2}):(\d{2})", hora or "")
    if mh:
        exp = dt.datetime.combine(d, dt.time(int(mh.group(1)), int(mh.group(2))), tzinfo=dt.timezone.utc) + dt.timedelta(hours=5)
    best = None
    for m in ms:
        try:
            hn, an = m["home"]["name"], m["away"]["name"]
        except Exception:
            continue
        if exp is not None:
            try: gap = abs((dt.datetime.fromisoformat(m["status"]["utcTime"].replace("Z", "+00:00")) - exp).total_seconds())
            except Exception: continue
            if gap > 3 * 3600: continue
        s_d = min(sim(home, hn), sim(away, an)); s_s = min(sim(home, an), sim(away, hn))
        s = max(s_d, s_s)
        if s >= 0.5 and (best is None or s > best[0]):
            best = (s, m, s_s > s_d)
    return best


def fm_stat(det, period, key):
    try:
        for g in det["content"]["stats"]["Periods"][period]["stats"]:
            for s in g.get("stats", []):
                if s.get("key") == key and isinstance(s.get("stats"), list) and len(s["stats"]) == 2:
                    return [int(float(x)) for x in s["stats"]]
    except Exception:
        pass
    return None


def fm_build(m, swapped, det):
    """Misma estructura que build_match, con datos de FotMob. Lado 0 = local del pick.
    'missing' = estadísticas que FotMob no trae (no se liquida con ellas); 'ok' por mitad solo si FH+SH == total."""
    hs, as_ = int(m["home"].get("score") or 0), int(m["away"].get("score") or 0)
    sc = [as_, hs] if swapped else [hs, as_]
    teams = [{"name": "", "tid": "", "st": [], "score": sc[0], "ls": []}, {"name": "", "tid": "", "st": [], "score": sc[1], "ls": []}]
    tot, per, ok, missing = {}, {s: {"FH": [0, 0], "SH": [0, 0]} for s in FM_KEYS}, {}, set()
    rv = (lambda x: x[::-1] if x else x) if swapped else (lambda x: x)
    for s, key in FM_KEYS.items():
        a = rv(fm_stat(det, "All", key))
        if a is None:
            if s != "red": missing.add(s)  # FotMob omite tarjetas rojas cuando no hubo
            tot[s] = [0, 0]; ok[s] = (s == "red")
            continue
        tot[s] = a
        fh, sh = rv(fm_stat(det, "FirstHalf", key)), rv(fm_stat(det, "SecondHalf", key))
        if fh and sh and [fh[i] + sh[i] for i in range(2)] == a:
            per[s]["FH"], per[s]["SH"] = fh, sh; ok[s] = True
        else:
            ok[s] = False
    ok["goals"] = False  # goles por mitad no verificables en este respaldo (el total sí se usa)
    return {"fin": True, "teams": teams, "tot": tot, "per": per, "ok": ok, "missing": missing, "src": "fotmob"}


def eval_football_fm(p, home, away, d):
    f = fm_find(home, away, d, p.get("hora", ""))
    if not f: return None, None, "partido no encontrado (ESPN ni FotMob)"
    _, m, swapped = f
    st = m.get("status", {})
    if st.get("cancelled") or (st.get("reason") or {}).get("shortKey") in ("postponed_short", "canceled_short", "cancelled_short"):
        try: ko = dt.datetime.fromisoformat(st["utcTime"].replace("Z", "+00:00"))
        except Exception: ko = None
        if ko and dt.datetime.now(dt.timezone.utc) > ko + dt.timedelta(hours=3):
            return "NULO", None, "partido aplazado/cancelado (FotMob)"
        return None, None, "no terminado"
    if not st.get("finished"): return None, None, "no terminado"
    det = http(f"https://www.fotmob.com/api/data/matchDetails?matchId={m['id']}")
    if not det: return None, None, "sin detalle FotMob"
    return None, fm_build(m, swapped, det), ""


def dos_arriba(ev, summ, teams):
    """Minuto y marcador en que cada lado del pick (0 = local) se puso 2 goles arriba, o None si nunca. Devuelve None entero si el orden de los
    goles no cuadra con el marcador final: entonces no se liquida."""
    c = ev["competitions"][0]; loc = next((str((x.get("team") or {}).get("id")) for x in c["competitors"] if x.get("homeAway") == "home"), "")
    sw = teams[0]["name"] != next((x["team"].get("displayName", "") for x in c["competitors"] if x.get("homeAway") == "home"), "")
    fin = tuple(x["score"] for x in (teams[::-1] if sw else teams))   # en el orden local-visitante de ESPN
    for lista in (c.get("details") or [], summ.get("keyEvents") or []):
        gs = sorted(((float((d.get("clock") or {}).get("value") or 0), "own" in str((d.get("type") or {}).get("type") or "").lower() or bool(d.get("ownGoal")), str((d.get("team") or {}).get("id")) == loc)
                     for d in lista if d.get("scoringPlay") and not d.get("shootout")), key=lambda x: x[0])
        for vuelta in (False, True):   # el gol en propia puede venir a nombre de un equipo o del otro
            m, t = [(0, 0)], [0]
            for seg, og, local in gs:
                h = local != (og and vuelta); m.append((m[-1][0] + h, m[-1][1] + (not h))); t.append(int(seg // 60) + (seg % 60 > 0))
            if m[-1] != fin: continue
            out = [None, None]
            for (a, b), mi in zip(m, t):
                for k, dif in ((0, a - b), (1, b - a)):
                    if dif >= 2 and out[k] is None: out[k] = (mi, (a, b))
            return [None if x is None else (x[0], x[1][::-1]) for x in out[::-1]] if sw else out
    return None


def gana_con_dos(p, home, away, m, dos):
    """Modelo de prueba "Gana con 2 Goles de Ventaja" (A24, 28/12/2026): Betano paga si el equipo gana o si se puso 2 goles arriba en algún momento.
    Solo para las filas con "GANA CON 2 GOLES" en el Argumento; los picks publicados no usan esta regla."""
    eq = re.sub(r"^\s*gana\b", " ", norm(p["seleccion"])).split(); ex = [x for x in ("home", "away") if norm(home if x == "home" else away).split() == eq]
    ld = ex[0] if len(ex) == 1 else lado(" ".join(eq), home, away)   # el nombre exacto manda (Paris FC y Paris Saint-Germain comparten palabra)
    if ld not in ("home", "away"): return None, "equipo de la selección no identificado"
    k = 0 if ld == "home" else 1; g = [m["teams"][0]["score"], m["teams"][1]["score"]]
    if g[k] > g[1 - k]: return "Ganó", f"marcador {g[0]}-{g[1]} (gana el partido)"
    if g[k] < 2: return "Perdió", f"marcador {g[0]}-{g[1]} (no ganó; con {g[k]} gol{'es' if g[k] != 1 else ''} no pudo ir 2 arriba)"
    if dos is None: return None, f"marcador {g[0]}-{g[1]}: falta el orden de los goles para saber si iba 2 arriba"
    if dos[k]: return "Ganó", f"marcador {g[0]}-{g[1]} (ganó por pago anticipado: iba {dos[k][1][0]}-{dos[k][1][1]} en el {dos[k][0]})"
    return "Perdió", f"marcador {g[0]}-{g[1]} (no ganó ni fue 2 arriba)"


def eval_football(p):
    d = dt.date.fromisoformat(p["fecha"][:10])
    if not equipos(p["partido"]): return None, "partido sin formato"
    home, away = equipos(p["partido"])
    f = find_event(home, away, d, p.get("hora", ""))
    if f:
        _, ev, swapped = f
        stt = ev["competitions"][0]["status"]["type"]
        if stt.get("name") in ("STATUS_POSTPONED", "STATUS_CANCELED", "STATUS_CANCELLED"):
            return "Nulo", "partido aplazado/cancelado (ESPN)"
        if not stt.get("completed"): return None, "no terminado"
        summ = detail(ev["id"])
        if not summ: return None, "sin detalle ESPN"
        m = build_match(ev, summ, home, away)
    else:
        res0, m, info0 = eval_football_fm(p, home, away, d)
        if res0 == "NULO": return "Nulo", info0
        if m is None: return None, info0
    if "GANA CON 2 GOLES" in (p.get("argumento") or ""):
        return gana_con_dos(p, home, away, m, dos_arriba(ev, summ, m["teams"]) if f else None)
    r = parse(p["seleccion"], home, away)
    n = norm(p["seleccion"])
    T = m["teams"]
    if p["mercado"] == "Doble oportunidad" or "doble oportunidad" in n:
        body = n.replace("doble oportunidad", " ")
        ld = lado(body, home, away); N_ = body.split()
        hs_ = ld == "home" or any(w in N_ for w in toks(home)); as__ = ld == "away" or any(w in N_ for w in toks(away))
        if hs_ and as__ and ld in ("home", "away") and "empate" in body and "sin empate" not in body: hs_, as__ = ld == "home", ld == "away"
        draw_ = bool(re.search(r"empate|empata", body)) and "sin empate" not in body
        s0, s1 = T[0]["score"], T[1]["score"]
        if draw_ and hs_ and not as__: cond = s0 >= s1
        elif draw_ and as__ and not hs_: cond = s1 >= s0
        elif (not draw_) and hs_ and as__: cond = s0 != s1
        else: return None, "selección no interpretada"
        return ("Ganó" if cond else "Perdió"), f"marcador {s0}-{s1} (doble oportunidad)"
    if r["stat"] == "btts":
        if ("tarjeta" in n or p["mercado"] == "Tarjetas") and {"yellow", "red"} & m.get("missing", set()): return None, "estadística no disponible (ni ESPN ni FotMob)"
        if "tarjeta" in n or p["mercado"] == "Tarjetas":
            ch = m["tot"]["yellow"][0] + m["tot"]["red"][0]; ca = m["tot"]["yellow"][1] + m["tot"]["red"][1]
            cond = (not (ch >= 2 and ca >= 2)) if re.search(r"no reciben", n) else (ch >= 1 and ca >= 1)
            return ("Ganó" if cond else "Perdió"), f"tarjetas {ch}-{ca}"
        mi = r.get("per", "All")
        if mi != "All" and not (m["ok"].get("goals") and all(len(x["ls"]) >= 2 for x in T)): return None, "marcador por mitad no verificable"
        g = [x["score"] if mi == "All" else x["ls"][0 if mi == "FH" else 1] for x in T]
        cond = g[0] >= 1 and g[1] >= 1
        if re.search(r"\bno\b", n) and "sí" not in p["seleccion"].lower(): cond = not cond
        return ("Ganó" if cond else "Perdió"), f"marcador {'' if mi == 'All' else '1T ' if mi == 'FH' else '2T '}{g[0]}-{g[1]}"
    if "line" not in r or "dir" not in r or r["stat"] == "?": return None, "selección no interpretada"
    if r["scope"] == "?": return None, "equipo de la selección no identificado"
    need = {"corners": ["corners"], "cards": ["yellow", "red"], "shots": ["shots"], "sot": ["sot"], "offsides": ["offsides"], "fouls": ["fouls"]}.get(r["stat"], [])
    if f and any(x in m.get("missing", set()) for x in need):   # ESPN no la tiene: probar FotMob, y solo si el marcador es el mismo
        m2 = eval_football_fm(p, home, away, d)[1]
        if m2 and [x["score"] for x in m2["teams"]] == [x["score"] for x in T]: m = m2
    if any(x in m.get("missing", set()) for x in need): return None, "estadística no disponible (ni ESPN ni FotMob)"
    v, txt_, ok = football_value(m, r)
    if v is None: return None, "selección no interpretada"
    if not ok: return None, "dato por mitad no verificable en ESPN"
    return verdict(v, r), f"{txt_} → {v} vs {r['line']}"


# ---------------------------------------------------------------- tenis (ESPN)
_tn = {}


def tennis_matches(d):
    out = []
    for off in (0, 1, -1):
        k = (d + dt.timedelta(days=off)).strftime("%Y%m%d")
        for tour in ("atp", "wta"):
            if (tour, k) not in _tn:
                j = http(f"https://site.api.espn.com/apis/site/v2/sports/tennis/{tour}/scoreboard?dates={k}")
                _tn[(tour, k)] = (j or {}).get("events", [])
            for ev in _tn[(tour, k)]:
                for g in ev.get("groupings", []):
                    if not re.search(r"Singles|Doubles", g.get("grouping", {}).get("displayName", "")): continue
                    out += g.get("competitions", [])
    return out


def games(ls):
    return sum(int(re.match(r"\d+", str(x.get("value", x.get("displayValue", "0")))).group(0)) if re.match(r"\d+", str(x.get("value", x.get("displayValue", "0")))) else 0 for x in ls)


def cname(x):
    if x.get("athlete"): return x["athlete"].get("displayName", "")
    if x.get("roster"): return x["roster"].get("displayName", "")
    return ""


def eval_tennis(p):
    d = dt.date.fromisoformat(p["fecha"][:10])
    if not equipos(p["partido"]): return None, "partido sin formato"
    a, b = equipos(p["partido"])
    for c in tennis_matches(d):
        cs = c.get("competitors", [])
        if len(cs) != 2: continue
        nm = [cname(x) for x in cs]
        if not all(nm): continue
        s = max(min(sim(a, nm[0]), sim(b, nm[1])), min(sim(a, nm[1]), sim(b, nm[0])))
        if s < 0.6: continue
        stt = c["status"]["type"]["name"]
        if stt not in ("STATUS_FINAL", "STATUS_RETIRED", "STATUS_WALKOVER"): return None, "no terminado"
        sets = [[int(re.match(r"\d+", str(l.get("value", 0))).group(0)) for l in x.get("linescores", [])] for x in cs]
        tot_games = sum(sum(s_) for s_ in sets)
        nsets = max(len(sets[0]), len(sets[1]))
        w = [bool(x.get("winner")) for x in cs]
        retired = stt != "STATUS_FINAL"
        n = norm(p["seleccion"])
        mk = norm(p["mercado"])
        who = None
        for i in range(2):
            if sim(nm[i], p["seleccion"]) >= 0.5 or any(t in n for t in toks(nm[i])): who = i if who is None else who
        info = f"{nm[0]} {'-'.join(map(str, sets[0]))} / {nm[1]} {'-'.join(map(str, sets[1]))}" + (" (retiro)" if retired else "")
        if "games" in mk or "juegos" in mk:
            r = parse(p["seleccion"], a, b)
            if "line" not in r: return None, "selección no interpretada"
            if retired: return "Nulo", info + " — partido incompleto"
            si = 0 if re.search(r"primer set|1er set|set 1\b|1 set\b", n) else 1 if re.search(r"segundo set|2do set|set 2\b|2 set\b", n) else None
            if si is not None:
                if len(sets[0]) <= si or len(sets[1]) <= si: return None, "set no jugado"
                g1 = sets[0][si] + sets[1][si]
                return verdict(g1, r), f"{info} → set {si + 1}: {g1} games vs {r['line']}"
            return verdict(tot_games, r), f"{info} → {tot_games} games vs {r['line']}"
        if "set" in mk and "total" in mk: return None, "total de sets: lo cubre la tarea diaria"
        if "set" in mk and who is not None:
            if retired: return "Nulo", info + " — partido incompleto"
            won = sum(1 for s1, s2 in zip(sets[who], sets[1 - who]) if s1 > s2)
            return ("Ganó" if won >= 1 else "Perdió"), f"{info} → sets ganados {won}"
        if "ganador" in mk and who is not None:
            if retired: return None, "retiro: revisar regla de la casa"
            return ("Ganó" if w[who] else "Perdió"), info
        return None, "mercado de tenis no interpretado"
    return None, "partido de tenis no encontrado en ESPN"


# ---------------------------------------------------------------- principal
def liquidar_mis():
    """Picks propios (Picks Libra, Origen = Mío): mismo motor que las propuestas (ESPN, fútbol y tenis, individuales y dobles).
    Lo que no se pueda verificar queda Pendiente para la tarea diaria (e-sports, challengers, etc.). El log no lleva nombres (repo público)."""
    today = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=5)).date()
    lo = (today - dt.timedelta(days=DAYS_BACK)).isoformat()
    flt = {"and": [{"or": [{"property": "Resultado", "select": {"equals": "Pendiente"}},
                           {"property": "Resultado", "select": {"is_empty": True}}]},
                   {"property": "Origen", "select": {"equals": "Mío"}},
                   {"property": "Fecha", "date": {"on_or_before": today.isoformat()}},
                   {"property": "Fecha", "date": {"on_or_after": lo}}]}
    pages = query_all(MIS_DS, flt)
    ok, quedan = 0, 0
    for pg in pages:
        pr = pg["properties"]
        p = {"id": pg["id"], "partido": txt(pr.get("Partido")), "seleccion": txt(pr.get("Selección")), "mercado": txt(pr.get("Mercado")),
             "deporte": txt(pr.get("Deporte")), "fecha": txt(pr.get("Fecha")), "hora": txt(pr.get("Hora"))}
        sel = norm(p["seleccion"])
        if p["deporte"] == "Tenis" and not p["mercado"]:
            p["mercado"] = "Total de games" if re.search(r"games|juegos", sel) else "Ganar un set" if re.search(r"\bset\b", sel) else "Ganador" if "gana" in sel else ""
        try:
            if p["deporte"] == "Fútbol": res, info = eval_football(p)
            elif p["deporte"] == "Tenis": res, info = eval_tennis(p)
            else: res, info = None, "deporte sin fuente automática (lo cubre la tarea diaria)"
        except Exception as e:
            res, info = None, f"error: {e}"
        if res is None:
            quedan += 1
            if info != "no terminado": log(f"  · mío pendiente: ...{pg['id'][-6:]} | {p['deporte']} → {info}")
            continue
        log(f"  mío {res}: ...{pg['id'][-6:]} | {p['deporte']}")
        if not DRY:
            notion("PATCH", f"pages/{pg['id']}", {"properties": {"Resultado": {"select": {"name": res}}}})
        ok += 1
    log(f"Mis picks liquidados: {ok}; sin liquidar: {quedan} de {len(pages)}")


TICKETS_DS = "fc8da454-4736-4e6e-a8a1-2b90a082fd7c"  # Tickets Libra (tickets publicados en Premium/Free por el publicador)


def liquidar_tickets():
    """Tickets publicados (Tickets Libra, Resultado = Pendiente): mismo motor que las propuestas (ESPN/FotMob).
    Solo tickets simples (un partido): los combinados con ' + ' quedan para marcarse a mano.
    El boleto diario del Free lee de aqui los tickets del Premium que ganaron. El log no lleva nombres (repo publico)."""
    today = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=5)).date()
    lo = (today - dt.timedelta(days=DAYS_BACK)).isoformat()
    flt = {"and": [{"or": [{"property": "Resultado", "select": {"equals": "Pendiente"}},
                           {"property": "Resultado", "select": {"is_empty": True}}]},
                   {"property": "Fecha", "date": {"on_or_before": today.isoformat()}},
                   {"property": "Fecha", "date": {"on_or_after": lo}}]}
    pages = query_all(TICKETS_DS, flt)
    ok, quedan = 0, 0
    for pg in pages:
        pr = pg["properties"]
        titulo = txt(pr.get("Ticket"))
        partido, _, seleccion = titulo.partition(" \u2014 ")
        fecha = txt(pr.get("Fecha"))
        if not fecha or not titulo:
            quedan += 1
            continue
        # cada pata del ticket (simple o combinado con ' + ') se liquida con el mismo motor; el combinado pierde si una pata pierde
        # y gana si todas ganan (patas Nulo se descartan). Si alguna pata no se puede verificar (p. ej. e-sports) queda a mano.
        resultados, infos = [], []
        for leg in [x for x in titulo.split(" + ") if x.strip()]:
            lp, _, ls = leg.partition(" \u2014 ")
            if not ls:
                resultados.append(None); infos.append("formato no reconocido"); continue
            p = {"id": pg["id"], "partido": lp.strip(), "seleccion": ls.strip(), "mercado": "", "deporte": "F\u00fatbol",
                 "fecha": fecha, "hora": ""}
            try:
                r_, i_ = eval_football(p)
            except Exception as e:
                r_, i_ = None, f"error: {e}"
            resultados.append(r_); infos.append(i_ or "")
        if "Perdi\u00f3" in resultados:
            res = "Perdi\u00f3"
        elif resultados and all(r_ in ("Gan\u00f3", "Nulo") for r_ in resultados):
            res = "Nulo" if all(r_ == "Nulo" for r_ in resultados) else "Gan\u00f3"
        else:
            res = None
        info = " + ".join(i_ for i_ in infos if i_)[:1500]
        if res is None:
            quedan += 1
            if info != "no terminado": log(f"  \u00b7 ticket pendiente: ...{pg['id'][-6:]} \u2192 {info}")
            continue
        log(f"  ticket {res}: ...{pg['id'][-6:]}")
        if not DRY:
            nota = txt(pr.get("Nota"))
            nota = (nota + " | " if nota else "") + "Dato real: " + (info or "")
            notion("PATCH", f"pages/{pg['id']}", {"properties": {"Resultado": {"select": {"name": res}}, "Nota": {"rich_text": rt(nota)}}})
        ok += 1
    log(f"Tickets liquidados: {ok}; sin liquidar: {quedan} de {len(pages)}")


def revisar(dias):
    """Segunda vuelta (25/12/2026): vuelve a mirar los picks de fútbol YA liquidados por este script y corrige los que no
    coincidan con el partido real. Nació porque la regla vieja tomó otro partido (por una palabra en común) y contó los goles
    de los dos equipos en una línea de equipo. El log solo lleva códigos de fila (repo público)."""
    import concurrent.futures as cf
    today = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=5)).date()
    flt = {"and": [{"or": [{"property": "Resultado", "select": {"equals": x}} for x in ("Ganó", "Perdió")]},
                   {"property": "Deporte", "select": {"equals": "Fútbol"}},
                   {"property": "Fecha", "date": {"on_or_after": (today - dt.timedelta(days=dias)).isoformat()}},
                   {"property": "Fecha", "date": {"before": today.isoformat()}}]}
    filas = []
    for pg in query_all(PROP_DS, flt):
        pr = pg["properties"]; dr = txt(pr.get("Dato real")) or ""
        if not re.match(r"(goles|c[oó]rners|tarjetas|remates|faltas|fueras de juego|marcador) ", dr) or "corregido" in dr: continue   # las de SofaScore ya llevan su fuente
        filas.append(({"id": pg["id"], "partido": txt(pr.get("Partido")) or "", "seleccion": txt(pr.get("Selección")) or "", "mercado": txt(pr.get("Mercado")),
                       "fecha": txt(pr.get("Fecha")), "hora": txt(pr.get("Hora")), "argumento": txt(pr.get("Argumento"))}, txt(pr.get("Resultado")), dr))
    dias_ = sorted({dt.date.fromisoformat(p["fecha"][:10]) + dt.timedelta(days=o) for p, _, _ in filas for o in (-1, 0, 1)})
    with cf.ThreadPoolExecutor(8) as ex: list(ex.map(scoreboard, dias_))
    igual, cambia, dudosos = 0, {}, 0
    def ev_de(p):
        if not equipos(p["partido"]): return None
        h, a = equipos(p["partido"]); return find_event(h, a, dt.date.fromisoformat(p["fecha"][:10]), p["hora"] or "")
    evs = {p["id"]: ev_de(p) for p, _, _ in filas}
    with cf.ThreadPoolExecutor(8) as ex: list(ex.map(detail, {f[1]["id"] for f in evs.values() if f}))
    for p, viejo, dr in filas:
        if not evs[p["id"]]:
            dudosos += 1; log(f"  ? {p['id'].replace('-', '')} {p['fecha'][:10]} {viejo}: ese partido no está en ESPN; revisar con otra fuente"); continue
        try: res, info = eval_football(p)
        except Exception as e: res, info = None, f"error: {e}"
        if res is None: dudosos += 1; log(f"  ? {p['id'].replace('-', '')} {p['fecha'][:10]} {viejo}: {info}"); continue
        if res == viejo: igual += 1; continue
        cambia[p["id"].replace("-", "")] = (res, info + f" (corregido: antes {viejo}, \"{dr}\")")
        log(f"  CAMBIA {p['id'].replace('-', '')} {p['fecha'][:10]} {viejo} -> {res}")
        if not DRY: notion("PATCH", f"pages/{p['id']}", {"properties": {"Resultado": {"select": {"name": res}}, "Dato real": {"rich_text": rt(cambia[p["id"].replace("-", "")][1])}}})
    log(f"REVISIÓN de {dias} días: {len(filas)} filas; iguales {igual}; cambian {len(cambia)}; dudosas {dudosos}" + (" · prueba, sin escribir" if DRY else ""))
    if not cambia: return
    esp = 0
    for pg in query_all(LEDGER_DS, {"or": [{"property": "Resultado", "select": {"equals": x}} for x in ("Ganó", "Perdió")]}):
        mt = re.search(r"([0-9a-f]{32})", (txt(pg["properties"].get("Propuesta origen")) or "").replace("-", ""))
        if mt and mt.group(1) in cambia:
            esp += 1
            if not DRY: notion("PATCH", f"pages/{pg['id']}", {"properties": {"Resultado": {"select": {"name": cambia[mt.group(1)][0]}}}})
    log(f"REVISIÓN: {esp} filas espejo en el registro publicado")


def main():
    if int(os.environ.get("REVISAR") or 0): return revisar(int(os.environ["REVISAR"]))
    today = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=5)).date()
    lo = (today - dt.timedelta(days=DAYS_BACK)).isoformat()
    # 06/12/2026: tambien se liquidan las filas de la pestana Pruebas (Descartada con Argumento "PRUEBA..." o "SOMBRA..."),
    # para que cada modelo en prueba tenga su record real. Las de Basquet las liquida la tarea NBA sombra.
    flt = {"and": [{"property": "Resultado", "select": {"equals": "Pendiente"}},
                   {"or": [{"property": "Decisión", "select": {"does_not_equal": "Descartada"}},
                           {"property": "Argumento", "rich_text": {"starts_with": "PRUEBA"}},
                           {"property": "Argumento", "rich_text": {"starts_with": "SOMBRA"}}]},
                   {"property": "Fecha", "date": {"on_or_before": today.isoformat()}},
                   {"property": "Fecha", "date": {"on_or_after": lo}}]}
    pages = query_all(PROP_DS, flt)
    log(f"Pendientes con fecha <= hoy: {len(pages)}")
    settled, left, dato = 0, {}, {}
    blocked, queue = False, []
    for pg in pages:
        pr = pg["properties"]
        p = {"id": pg["id"], "partido": txt(pr.get("Partido")), "seleccion": txt(pr.get("Selección")), "mercado": txt(pr.get("Mercado")),
             "deporte": txt(pr.get("Deporte")), "fecha": txt(pr.get("Fecha")), "hora": txt(pr.get("Hora")), "argumento": txt(pr.get("Argumento"))}
        try:
            if p["deporte"] == "Fútbol": res, info = eval_football(p)
            elif p["deporte"] == "Tenis": res, info = eval_tennis(p)
            else: res, info = None, "deporte sin fuente automática (lo cubre la tarea diaria con búsqueda web)"
        except Exception as e:
            res, info = None, f"error: {e}"
        if res is None:
            left[pg["id"]] = info
            if info != "no terminado": log(f"  · pendiente: ...{pg['id'][-6:]} → {info}")
            continue
        dato[pg["id"]] = (res, info)
        log(f"  {res}: ...{pg['id'][-6:]} | {p['deporte']}")
        applied = False
        if not DRY and not blocked:
            props = {"Resultado": {"select": {"name": res}}, "Dato real": {"rich_text": rt(info)}}
            try:
                notion("PATCH", f"pages/{pg['id']}", {"properties": props})
                applied = True
            except RuntimeError as e:
                if "403" not in str(e): raise
                blocked = True
                log("AVISO: la integración de Notion no tiene permiso de edición (activar 'Update content' en la integración)")
        queue.append({"id": pg["id"], "url": "https://app.notion.com/p/" + pg["id"].replace("-", ""), "partido": p["partido"], "fecha": p["fecha"][:10],
                      "seleccion": p["seleccion"], "resultado": res, "dato_real": info, "aplicado": applied})
        settled += 1
    log(f"Propuestas liquidadas: {settled}; sin liquidar: {len(left)}")

    # espejo en Picks de Claude (ledger)
    try:
        led = query_all(LEDGER_DS, {"property": "Resultado", "select": {"equals": "Pendiente"}})
    except RuntimeError as e:
        log("AVISO: Picks de Claude no es accesible para la integración (conectarla en Notion: ··· > Conexiones). " + str(e)[:120])
        led = []
    mir = 0
    for pg in led:
        pr = pg["properties"]
        org = txt(pr.get("Propuesta origen"))
        mt = re.search(r"([0-9a-f]{32})", org.replace("-", "")) if org else None
        if not mt: continue
        pid = mt.group(1); pid = f"{pid[:8]}-{pid[8:12]}-{pid[12:16]}-{pid[16:20]}-{pid[20:]}"
        if pid in dato:
            res, info = dato[pid]
        else:
            src = notion("GET", f"pages/{pid}")
            rs = txt(src["properties"].get("Resultado"))
            if rs not in ("Ganó", "Perdió", "Nulo", "½ Ganó", "½ Perdió"): continue
            res, info = rs, txt(src["properties"].get("Dato real"))
        nota = txt(pr.get("Nota"))
        if "Dato real:" not in nota and info:
            nota = (nota + " | " if nota else "") + "Dato real: " + info
        if not DRY:
            notion("PATCH", f"pages/{pg['id']}", {"properties": {"Resultado": {"select": {"name": res}}, "Nota": {"rich_text": rt(nota)}}})
        mir += 1
    log(f"Picks de Claude (ledger) espejados: {mir} de {len(led)} pendientes")
    # picks propios (Picks Libra, Origen = Mío)
    try:
        liquidar_mis()
    except (RuntimeError, SystemExit) as e:
        log("AVISO: no se pudo procesar Picks Libra (¿la integración de Notion tiene acceso a esa base?) " + str(e)[:120])
    # tickets publicados en Premium/Free (para el boleto diario del Free)
    try:
        liquidar_tickets()
    except (RuntimeError, SystemExit) as e:
        log("AVISO: no se pudo procesar Tickets Libra (¿la integración de Notion tiene acceso a esa base?) " + str(e)[:120])
    # resumen para el log de Actions
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as f:
            f.write("```\n" + "\n".join(LOG[-80:]) + "\n```\n")


if __name__ == "__main__":
    main()
