"""Envia los logos de Mavline (envio-logos/*.zip) al canal de trabajo como ARCHIVO, sin compresion, para bajarlos en el telefono.
Solo al canal de trabajo "LibraBot - Claude - Picks": nunca al Free ni al Premium. No borra nada.
Carpetas del zip: "1-Titulo del grupo/01 nombre.png". DESDE = numero de grupo por el que empezar (si se corto).
Los videos van dos veces: para verlos y guardarlos en la galeria, y como archivo original."""
import glob, json, os, time, zipfile
import ganados_free as g

HERE = os.path.dirname(os.path.abspath(__file__))
TIPO = {".png": "image/png", ".mp4": "video/mp4"}


def grupos():
    r = {}
    for z in sorted(glob.glob(os.path.join(HERE, "envio-logos", "*.zip"))):
        with zipfile.ZipFile(z) as f:
            for n in f.namelist():
                if n[-4:].lower() in TIPO:
                    r.setdefault(n.split("/")[0], {})[n.split("/")[-1]] = f.read(n)
    return [(k[2:], sorted(v.items())) for k, v in sorted(r.items())]


def envia(metodo, campos, archivos=None):
    r = g.tg_call(metodo, {"chat_id": g.PRUEBA_CHAT, **campos}, archivos)
    time.sleep(3.5)
    return r


def main():
    desde, malos, bien = int(os.environ.get("DESDE") or 1), 0, 0
    G = grupos()
    print(len(G), "grupos ·", sum(len(v) for _, v in G), "archivos", flush=True)
    for i, (titulo, items) in enumerate(G, 1):
        if i < desde:
            continue
        envia("sendMessage", {"text": f"📁 MAVLINE · {titulo.upper()}"})
        for n, d in items:
            if n.endswith(".mp4"):
                r = envia("sendVideo", {"caption": n[3:-4], "width": 1080, "height": 1080, "supports_streaming": "true"}, {"video": (n[3:], "video/mp4", d)})
                ok = bool(r.get("ok"))
                malos += not ok
                print(i, n, "video", (r.get("result") or {}).keys() & {"video", "animation"} if ok else r.get("error"), flush=True)
        for a in range(0, len(items), 10):
            tanda = items[a:a + 10]
            if len(tanda) == 1:  # un album necesita dos o mas
                n, d = tanda[0]
                r = envia("sendDocument", {"disable_content_type_detection": "true"}, {"document": (n[3:], TIPO[n[-4:]], d)})
                res = [r["result"]] if r.get("ok") else []
            else:
                med = [{"type": "document", "media": f"attach://f{j}", "disable_content_type_detection": True} for j in range(len(tanda))]
                r = envia("sendMediaGroup", {"media": json.dumps(med)}, {f"f{j}": (n[3:], TIPO[n[-4:]], d) for j, (n, d) in enumerate(tanda)})
                res = r["result"] if r.get("ok") else []
                time.sleep(2 * len(tanda))
            if not r.get("ok"):
                malos += len(tanda)
                print(i, "FALLO", r.get("error"), flush=True)
                continue
            for (n, d), x in zip(tanda, res):  # llega entero si pesa lo mismo
                igual = (x.get("document") or {}).get("file_size") == len(d)
                bien += igual
                malos += not igual
                print(i, "OK" if igual else "DISTINTO", n, len(d), flush=True)
    print(f"archivos originales que llegaron iguales: {bien} · problemas: {malos}")
    if malos:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
