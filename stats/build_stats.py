"""Estadisticas publicas de la temporada actual por liga, equipo y arbitro.

Fuente: football-data.co.uk (CSV gratis, temporada 2026/27, se actualiza 1-2 veces por semana).
Salida: stats/equipos.json (sin picks ni nombres de apuestas: solo datos publicos de partidos).
La leen el analizador de Betano (via raw.githubusercontent.com) y las tareas para la ficha del partido.

Tarjetas en "puntos Betano": amarilla = 1, roja = 2 (como cuenta Betano el mercado de tarjetas).
Uso: python stats/build_stats.py   (env TEMPORADA=2627 por defecto, OUT=stats/equipos.json)
"""
import csv
import io
import json
import os
import statistics
import sys
import time
import urllib.request
from datetime import datetime, timezone, timedelta

TEMPORADA = os.environ.get("TEMPORADA", "2627")
OUT = os.environ.get("OUT", os.path.join(os.path.dirname(os.path.abspath(__file__)), "equipos.json"))
LIGAS = {
    "E0": "Premier League", "SP1": "LaLiga", "SP2": "LaLiga 2", "D1": "Bundesliga", "I1": "Serie A",
    "F1": "Ligue 1", "N1": "Eredivisie", "P1": "Primeira Liga", "T1": "Super Lig",
    "E1": "Championship", "D2": "2. Bundesliga", "SC0": "Premiership Escocia", "B1": "Pro League Bélgica", "G1": "Super League Grecia",
}
URL = "https://www.football-data.co.uk/mmz4281/{t}/{c}.csv"
ULTIMOS = 10


def bajar(codigo):
    url = URL.format(t=TEMPORADA, c=codigo)
    for intento in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "libra-stats/1.0"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read().decode("utf-8-sig", errors="replace")
        except Exception as e:  # 429 o red: esperar y reintentar
            print(f"{codigo}: intento {intento + 1} fallo ({e})", file=sys.stderr)
            time.sleep(30 * (intento + 1))
    return None


def num(fila, col):
    v = (fila.get(col) or "").strip()
    try:
        return int(float(v))
    except ValueError:
        return None


def dec(fila, col):
    try:
        v = float((fila.get(col) or "").strip())
        return v if v > 1 else None
    except ValueError:
        return None


def fecha(s):
    for f in ("%d/%m/%Y", "%d/%m/%y"):
        try:
            return datetime.strptime(s, f)
        except ValueError:
            pass
    return None


def pct(a, n):
    return round(100.0 * a / n, 1) if n else None


def media(xs):
    xs = [x for x in xs if x is not None]
    return round(sum(xs) / len(xs), 2) if xs else None


def partidos(texto):
    out = []
    for f in csv.DictReader(io.StringIO(texto)):
        d = fecha(f.get("Date", ""))
        fthg, ftag = num(f, "FTHG"), num(f, "FTAG")
        if not d or fthg is None or ftag is None or not f.get("HomeTeam"):
            continue
        hy, ay, hr, ar = (num(f, c) or 0 for c in ("HY", "AY", "HR", "AR"))
        out.append({
            "d": d, "L": f["HomeTeam"].strip(), "V": f["AwayTeam"].strip(),
            "g": (fthg, ftag), "g1": (num(f, "HTHG"), num(f, "HTAG")),
            "tb": (hy + 2 * hr, ay + 2 * ar), "am": (hy, ay),
            "cor": (num(f, "HC"), num(f, "AC")), "fal": (num(f, "HF"), num(f, "AF")),
            "tir": (num(f, "HS"), num(f, "AS")), "arb": (f.get("Referee") or "").strip(),
            "q": [dec(f, c) for c in ("AvgH", "AvgD", "AvgA")], "hay_tb": num(f, "HY") is not None,
        })
    out.sort(key=lambda p: p["d"])
    return out


def perfil_liga(ps):
    n = len(ps)
    tot = lambda k: [p[k][0] + p[k][1] if None not in p[k] else None for p in ps]
    goles, cor, tb, fal = tot("g"), tot("cor"), tot("tb"), tot("fal")
    g1 = [p["g1"][0] + p["g1"][1] if None not in p["g1"] else None for p in ps]
    cor_ok = [c for c in cor if c is not None]
    return {
        "pj": n, "goles": media(goles),
        "mas15": pct(sum(1 for g in goles if g >= 2), n), "mas25": pct(sum(1 for g in goles if g >= 3), n),
        "mas35": pct(sum(1 for g in goles if g >= 4), n), "mas45": pct(sum(1 for g in goles if g >= 5), n),
        "ambos": pct(sum(1 for p in ps if p["g"][0] > 0 and p["g"][1] > 0), n),
        "t1_mas05": pct(sum(1 for x in g1 if x), n),
        "t2_mas05": pct(sum(1 for p, x in zip(ps, g1) if x is not None and p["g"][0] + p["g"][1] - x > 0), n),
        "corners": media(cor), "corners_sd": round(statistics.pstdev(cor_ok), 2) if len(cor_ok) > 1 else None,
        "corners_mas": {str(l): pct(sum(1 for c in cor_ok if c > l), len(cor_ok)) for l in (7.5, 8.5, 9.5, 10.5, 11.5)},
        "tarjetas": media(tb),
        "tarjetas_mas": {str(l): pct(sum(1 for t in tb if t > l), n) for l in (2.5, 3.5, 4.5, 5.5)},
        "faltas": media(fal),
    }


# A25 (30/12/2026): cuanto se viene quedando corto (+) o largo (-) el modelo CYT de tarjetas en esta liga y temporada.
# Recorre los partidos en orden, pronostica cada uno solo con lo anterior y promedia el fallo, encogido con 100 partidos.
# Prueba en 29.328 partidos: 2020-24 igual (6,002), 2024-27 mejor (6,131 -> 6,101). Solo lo usan las Pruebas (modelo_cyt.js).
CYT_Y = (-1.0679, 0.2841, 0.5192, 0.0924, -0.0922, 5.4157)


def ajuste_tarjetas(ps):
    eq, tot, fallo, n = {}, [], 0.0, 0
    for p in ps:
        if not p["hay_tb"]:
            continue
        a, b = p["tb"]
        h, v = eq.setdefault(p["L"], [0, 0, 0]), eq.setdefault(p["V"], [0, 0, 0])
        if len(tot) >= 20 and all(p["q"]):
            m = sum(tot) / len(tot)
            r = [1 / x for x in p["q"]]
            ph, pd, pa = (x / sum(r) for x in r)
            t = lambda e, i: (e[i] + 5 * m / 2) / (e[0] + 5)
            w = CYT_Y
            mu = w[0] + w[1] * (t(h, 1) + t(v, 1)) + w[2] * (t(h, 2) + t(v, 2)) + w[3] * m + w[4] * abs(ph - pa) + w[5] * pd
            fallo += a + b - max(0.5, mu)
            n += 1
        for e, x, y in ((h, a, b), (v, b, a)):
            e[0] += 1
            e[1] += x
            e[2] += y
        tot.append(a + b)
    return round(fallo / (n + 100), 2) if n >= 30 else 0


def perfil_equipos(ps):
    eq = {}
    for p in ps:
        for lado, rival_lado, cond in ((0, 1, "C"), (1, 0, "F")):
            nombre = p["L"] if lado == 0 else p["V"]
            rival = p["V"] if lado == 0 else p["L"]
            e = eq.setdefault(nombre, {"C": [], "F": [], "todos": []})
            fila = {
                "f": p["d"].strftime("%d/%m"), "c": cond, "r": rival,
                "gf": p["g"][lado], "gc": p["g"][rival_lado],
                "g1": None if None in p["g1"] else p["g1"][0] + p["g1"][1],
                "tf": p["tb"][lado], "tc": p["tb"][rival_lado],
                "cf": p["cor"][lado], "cc": p["cor"][rival_lado],
                "ff": p["fal"][lado], "fc": p["fal"][rival_lado],
                "sf": p["tir"][lado], "sc": p["tir"][rival_lado], "arb": p["arb"] or None,
            }
            e[cond].append(fila)
            e["todos"].append(fila)
    out = {}
    for nombre, e in eq.items():
        r = {}
        for cond in ("C", "F"):
            fs = e[cond]
            n = len(fs)
            r[cond] = {
                "pj": n,
                "gf": media([x["gf"] for x in fs]), "gc": media([x["gc"] for x in fs]),
                "t1_mas05": pct(sum(1 for x in fs if x["g1"]), n),
                "tarj_f": media([x["tf"] for x in fs]), "tarj_c": media([x["tc"] for x in fs]),
                "tarj_total": media([x["tf"] + x["tc"] for x in fs]),
                "cor_f": media([x["cf"] for x in fs]), "cor_c": media([x["cc"] for x in fs]),
                "cor_total": media([x["cf"] + x["cc"] if x["cf"] is not None and x["cc"] is not None else None for x in fs]),
                "fal_f": media([x["ff"] for x in fs]), "fal_c": media([x["fc"] for x in fs]),
                "tir_f": media([x["sf"] for x in fs]), "tir_c": media([x["sc"] for x in fs]),
            }
        r["ultimos"] = [
            [x["f"], x["c"], x["r"], f'{x["gf"]}-{x["gc"]}', x["g1"], x["tf"], x["tc"], x["cf"], x["cc"], x["ff"], x["fc"]]
            for x in reversed(e["todos"][-ULTIMOS:])
        ]
        out[nombre] = r
    return out


def perfil_arbitros(ps):
    arb = {}
    for p in ps:
        if p["arb"]:
            arb.setdefault(p["arb"], []).append(p)
    out = {}
    for nombre, xs in arb.items():
        tb = [x["tb"][0] + x["tb"][1] for x in xs]
        out[nombre] = {
            "pj": len(xs), "tarjetas": media(tb),
            "amarillas": media([x["am"][0] + x["am"][1] for x in xs]),
            "faltas": media([x["fal"][0] + x["fal"][1] if None not in x["fal"] else None for x in xs]),
            "tarjetas_mas": {str(l): pct(sum(1 for t in tb if t > l), len(tb)) for l in (3.5, 4.5, 5.5)},
        }
    return out


def main():
    lima = datetime.now(timezone(timedelta(hours=-5)))
    salida = {
        "actualizado": lima.strftime("%d/%m/%Y %H:%M") + " Lima",
        "temporada": TEMPORADA, "fuente": "football-data.co.uk",
        "nota": "Tarjetas en puntos Betano (amarilla 1, roja 2). C = en casa, F = fuera. "
                "ultimos = [fecha, C/F, rival, marcador, goles 1T del partido, tarj. propias, tarj. rival, "
                "corners propios, corners rival, faltas propias, faltas rival].",
        "ligas": {},
    }
    for i, (codigo, nombre) in enumerate(LIGAS.items()):
        if i:
            time.sleep(8)  # el servidor limita peticiones (429)
        texto = bajar(codigo)
        if not texto:
            print(f"{codigo}: sin datos", file=sys.stderr)
            continue
        ps = partidos(texto)
        if not ps:
            continue
        salida["ligas"][codigo] = {
            "nombre": nombre, "ultimo_partido": ps[-1]["d"].strftime("%d/%m/%Y"),
            "perfil": dict(perfil_liga(ps), tarjetas_aj=ajuste_tarjetas(ps)), "equipos": perfil_equipos(ps), "arbitros": perfil_arbitros(ps),
        }
        print(f"{codigo}: {len(ps)} partidos, ultimo {ps[-1]['d']:%d/%m}")
    if not salida["ligas"]:
        print("ninguna liga descargada: no se sobrescribe", file=sys.stderr)
        sys.exit(1)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(salida, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"escrito {OUT} ({os.path.getsize(OUT) // 1024} KB)")


if __name__ == "__main__":
    main()
