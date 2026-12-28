"""Envia los banners de Mavline (envio/*.zip) al canal de trabajo, para descargarlos desde el telefono.
Solo al canal de trabajo "LibraBot - Claude - Picks": nunca al Free ni al Premium. DESDE = numero por el que empezar (si se corto).
Al final manda las imagenes fijas tambien como archivo (sin compresion) y, con BORRAR=si, quita los banners viejos recortados del 26/12:
solo mensajes con el texto exacto de un banner o de sus titulos y enviados antes de ANTES. Cualquier otro mensaje no se toca."""
import calendar, glob, json, os, time, zipfile
import ganados_free as g

HERE = os.path.dirname(os.path.abspath(__file__))
ANTES = calendar.timegm((2026, 12, 27, 0, 0, 0))  # 26/12 19:00 de Lima: los viejos salieron a las 15:37
PAUSA = 3.2


def archivos():
    r = {}
    for z in sorted(glob.glob(os.path.join(HERE, "envio", "*.zip"))):
        with zipfile.ZipFile(z) as f:
            for n in f.namelist():
                if n.lower().endswith((".mp4", ".png", ".jpg")):
                    r[n] = f.read(n)
    # nombres: "1-Free/1-Animados/01 Inversion del dia.mp4"
    return sorted(r.items())


def partes(n):
    p = n.split("/")
    canal, tipo, nombre = p[-3][2:], p[-2][2:], p[-1].rsplit(".", 1)[0]
    return canal, tipo, f"{canal} · {nombre[3:]}"


def titulo(canal, tipo):
    return f"📁 {canal.upper()} · {tipo.upper()}"


def borrar_viejos(items, desde_id):
    """Baja desde desde_id mirando cada mensaje (se reenvia sin sonido y se quita la copia) y borra solo los banners viejos."""
    caps = {partes(n)[2] for n, _ in items}
    tits = {titulo(*partes(n)[:2]) for n, _ in items}
    primero, n_borrados, otros, m = titulo("Free", "Animados"), 0, 0, desde_id
    for m in range(desde_id, max(0, desde_id - 130), -1):
        r = g.tg_call("forwardMessage", {"chat_id": g.PRUEBA_CHAT, "from_chat_id": g.PRUEBA_CHAT, "message_id": m, "disable_notification": "true"})
        time.sleep(PAUSA)
        if not r.get("ok"):
            continue
        x = r["result"]
        g.tg_call("deleteMessage", {"chat_id": g.PRUEBA_CHAT, "message_id": x["message_id"]})
        fecha = (x.get("forward_origin") or {}).get("date") or x.get("forward_date") or 0
        txt = x.get("text") or x.get("caption") or ""
        if 0 < fecha < ANTES and (txt in tits or txt in caps):
            d = g.tg_call("deleteMessage", {"chat_id": g.PRUEBA_CHAT, "message_id": m})
            n_borrados += bool(d.get("ok"))
            if not d.get("ok"):
                print("no se pudo borrar uno:", d.get("error"), flush=True)
            if txt == primero:
                break
        else:
            otros += 1
    print(f"viejos borrados: {n_borrados} · otros mensajes sin tocar: {otros}", flush=True)


def logos():
    """DESDE=logo: manda solo envio/logo-premium.mp4, como animacion y como archivo original.
    DESDE=logo-limpiar: borra solo los 4 mensajes de la primera version (negra) del logo animado, por su texto exacto."""
    viejos = {f"PREMIUM · Logo animado, {x}{y}" for x in ("con la palabra", "solo el símbolo") for y in ("", " (archivo original)")}
    if os.environ.get("DESDE") == "logo-limpiar":
        r = g.tg_call("sendMessage", {"chat_id": g.PRUEBA_CHAT, "text": "·", "disable_notification": "true"})
        m = r["result"]["message_id"]
        g.tg_call("deleteMessage", {"chat_id": g.PRUEBA_CHAT, "message_id": m})
        n = 0
        for i in range(m - 1, max(0, m - 60), -1):
            r = g.tg_call("forwardMessage", {"chat_id": g.PRUEBA_CHAT, "from_chat_id": g.PRUEBA_CHAT, "message_id": i, "disable_notification": "true"})
            time.sleep(PAUSA)
            if not r.get("ok"):
                continue
            x = r["result"]
            g.tg_call("deleteMessage", {"chat_id": g.PRUEBA_CHAT, "message_id": x["message_id"]})
            if (x.get("caption") or "") in viejos:
                n += bool(g.tg_call("deleteMessage", {"chat_id": g.PRUEBA_CHAT, "message_id": i}).get("ok"))
                if n == len(viejos):
                    break
        print("logos viejos borrados:", n)
        return
    data = open(os.path.join(HERE, "envio", "logo-premium.mp4"), "rb").read()
    cap, fallos = "MAVLINE PREMIUM · Logo animado en oro", 0
    for metodo, campo, extra in (("sendAnimation", "animation", {"width": 1080, "height": 1080, "duration": 5}),
                                 ("sendDocument", "document", {"disable_content_type_detection": "true"})):
        texto = cap if campo == "animation" else cap + " (archivo original)"
        r = g.tg_call(metodo, {"chat_id": g.PRUEBA_CHAT, "caption": texto, **extra}, {campo: ("mavline-premium-oro.mp4", "video/mp4", data)})
        x = r.get("result") or {}
        med = x.get("animation") or x.get("document") or {}
        fallos += not r.get("ok")
        print(metodo, f"OK {med.get('file_size')} de {len(data)}" if r.get("ok") else f"FALLO {r.get('error')}", flush=True)
        time.sleep(PAUSA)
    if fallos:
        raise SystemExit(f"{fallos} no salieron")


def main():
    if (os.environ.get("DESDE") or "").startswith("logo"):
        return logos()
    desde = int(os.environ.get("DESDE") or 1)
    items = archivos()
    print(len(items), "archivos")
    grupo, fallos, primer_id = None, 0, None

    def anota(r):
        nonlocal primer_id
        x = r.get("result")
        x = x[0] if isinstance(x, list) else x
        if primer_id is None and r.get("ok"):
            primer_id = x["message_id"]

    for i, (n, data) in enumerate(items, 1):
        if i < desde:
            continue
        canal, tipo, cap = partes(n)
        if (canal, tipo) != grupo:
            grupo = (canal, tipo)
            anota(g.tg_call("sendMessage", {"chat_id": g.PRUEBA_CHAT, "text": titulo(canal, tipo)}))
            time.sleep(3)
        if n.endswith(".mp4"):
            r = g.tg_call("sendAnimation", {"chat_id": g.PRUEBA_CHAT, "caption": cap, "width": 1920, "height": 960, "duration": 4},
                          {"animation": (f"mavline-{i:02d}.mp4", "video/mp4", data)})
        else:
            r = g.tg_call("sendPhoto", {"chat_id": g.PRUEBA_CHAT, "caption": cap}, {"photo": (f"mavline-{i:02d}.png", "image/png", data)})
        ok = bool(r.get("ok"))
        anota(r)
        fallos += not ok
        x = (r.get("result") or {}) if ok else {}
        med = x.get("animation") or (x.get("photo") or [{}])[-1]
        print(i, f"OK {med.get('width')}x{med.get('height')} {med.get('file_size')} de {len(data)}" if ok else f"FALLO {r.get('error')}", flush=True)
        time.sleep(PAUSA)
    fijos = [(n, d) for n, d in items if not n.endswith(".mp4")]
    g.tg_call("sendMessage", {"chat_id": g.PRUEBA_CHAT, "text": "📎 IMÁGENES FIJAS EN ARCHIVO ORIGINAL (sin compresión)"})
    for a in range(0, len(fijos), 7):
        med, fil = [], {}
        for j, (n, d) in enumerate(fijos[a:a + 7]):
            cap = partes(n)[2]
            med.append({"type": "document", "media": f"attach://f{j}", "caption": cap})
            fil[f"f{j}"] = (cap.replace(" · ", " - ") + ".png", "image/png", d)
        r = g.tg_call("sendMediaGroup", {"chat_id": g.PRUEBA_CHAT, "media": json.dumps(med)}, fil)
        fallos += not r.get("ok")
        print("originales", len(med), "OK" if r.get("ok") else f"FALLO {r.get('error')}", flush=True)
        time.sleep(20)
    if fallos:
        raise SystemExit(f"{fallos} no salieron; no se borra nada")
    if os.environ.get("BORRAR") == "si" and primer_id:
        borrar_viejos(items, primer_id - 1)


if __name__ == "__main__":
    main()
