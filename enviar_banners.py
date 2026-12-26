"""Envia los banners de Mavline (envio/*.zip) al canal de trabajo, para descargarlos desde el telefono.
Solo al canal de trabajo "LibraBot - Claude - Picks": nunca al Free ni al Premium. DESDE = numero por el que empezar (si se corto)."""
import glob, io, os, struct, time, zipfile
import ganados_free as g

HERE = os.path.dirname(os.path.abspath(__file__))


def archivos():
    r = {}
    for z in sorted(glob.glob(os.path.join(HERE, "envio", "*.zip"))):
        with zipfile.ZipFile(z) as f:
            for n in f.namelist():
                if n.lower().endswith((".mp4", ".png", ".jpg")):
                    r[n] = f.read(n)
    # nombres: "1-Free/1-Animados/01 Inversion del dia.mp4"
    return sorted(r.items())


def main():
    desde = int(os.environ.get("DESDE") or 1)
    items = archivos()
    print(len(items), "archivos")
    grupo, fallos = None, 0
    for i, (n, data) in enumerate(items, 1):
        if i < desde:
            continue
        partes = n.split("/")
        canal, tipo = partes[-3][2:], partes[-2][2:]
        if (canal, tipo) != grupo:
            grupo = (canal, tipo)
            g.tg_call("sendMessage", {"chat_id": g.PRUEBA_CHAT, "text": f"📁 {canal.upper()} · {tipo.upper()}"})
            time.sleep(3)
        nombre = partes[-1].rsplit(".", 1)[0]
        cap = f"{canal} · {nombre[3:]}"
        if n.endswith(".mp4"):
            r = g.tg_call("sendAnimation", {"chat_id": g.PRUEBA_CHAT, "caption": cap, "width": 1584, "height": 512, "duration": 4},
                          {"animation": (f"mavline-{i:02d}.mp4", "video/mp4", data)})
        else:
            r = g.tg_call("sendPhoto", {"chat_id": g.PRUEBA_CHAT, "caption": cap}, {"photo": (f"mavline-{i:02d}.png", "image/png", data)})
        ok = bool(r.get("ok"))
        fallos += not ok
        print(i, "OK" if ok else f"FALLO {r.get('error')}", flush=True)
        time.sleep(3.2)
    if fallos:
        raise SystemExit(f"{fallos} no salieron")


if __name__ == "__main__":
    main()
