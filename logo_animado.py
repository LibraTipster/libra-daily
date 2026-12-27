# python logo_animado.py <salida> gira|golpe [paso=1]
# Logo animado para la foto de perfil de Telegram: 1080x1080, 60 cuadros por segundo, bucle continuo.
# Mismo dibujo que 3-fotos-de-perfil/perfil-telegram.png (medidas del SVG oficial). El primer cuadro es el logo quieto.
# La lanza es un prisma de 4 caras: al girar 90 grados vuelve a verse igual que en el logo. Sin brillos ni sombras (regla de marca).
import os, sys
from math import sin, cos, pi, radians, exp, floor
import numpy as np
from PIL import Image, ImageDraw

W, SS, FPS = 1080, 3, 60
K = 310 / 552 * W / 640                      # escala del logo dentro de la foto de perfil
X0, Y0 = (165 - 236 * 310 / 552) * W / 640, (174.6 - 240 * 310 / 552) * W / 640
FONDO, BLANCO = (11, 11, 13), (255, 255, 255)
CX = 512.0
M = [(236, 240), (487, 498.5), (491.5, 616.2), (315, 434.4), (315, 690.6), (236, 772)]
PERFIL = [(170, 0), (361, 34.9), (388, 14.9), (405, 14.9), (415, 24.9), (427, 14.9), (831, 0)]
CLARO, OSCURO = (250, 204, 21), (208, 155, 0)
TONOS = {3: (CLARO, CLARO), 4: ((221, 168, 0), (174, 128, 0))}   # anillo


def tono(a, b, normal):                      # -45 grados = cara izquierda del logo; +45 = cara derecha
    t = min(1.15, max(-.15, (normal + 45) / 90))
    return tuple(int(round(min(255, max(0, x + (y - x) * t)))) for x, y in zip(a, b))


def dibuja(giro, dy, abre, camara=0.0):
    im = Image.new('RGB', (W * SS, W * SS), FONDO)
    d = ImageDraw.Draw(im)
    p = lambda x, y: ((X0 + x * K) * SS, (Y0 + (y + camara) * K) * SS)
    d.polygon([p(x - abre, y) for x, y in M], fill=BLANCO)
    d.polygon([p(1024 - x + abre, y) for x, y in M], fill=BLANCO)
    g = giro % 90
    for i in range(len(PERFIL) - 1):
        (y1, w1), (y2, w2) = PERFIL[i], PERFIL[i + 1]
        a, b = TONOS.get(i, (CLARO, OSCURO))
        for v in (g - 180, g - 90, g):       # cada cara va de la arista v a la v+90
            n = v + 45
            if not -90 < n < 90:
                continue
            s1, s2 = sin(radians(v)), sin(radians(v + 90))
            d.polygon([p(CX + w1 * s1, y1 + dy), p(CX + w1 * s2, y1 + dy), p(CX + w2 * s2, y2 + dy), p(CX + w2 * s1, y2 + dy)], fill=tono(a, b, n))
    return np.asarray(im.reduce(SS)).astype(np.float32)


def suave(x):
    x = min(1, max(0, x))
    return x * x * x * (x * (6 * x - 15) + 10)


def gira(t):                                 # 4 s: la lanza gira sobre su eje y flota un poco; la M no se mueve
    u = t / 4
    return 360 * u - 34 * sin(2 * pi * u), -5 * (1 - cos(2 * pi * u)), 0, 0


def golpe(t):                                # 5 s: la lanza sube, cae y se clava; la M se abre con el golpe y vuelve a su sitio
    T = 2.25
    if t < T:
        baja = 14 * suave((t - .8) / .28) * (t < 1.08) + 14 * (t >= 1.08)
        x = max(0, (t - 1.08) / .42)
        dy = baja - 1150 * min(1, x) ** 2.2
        giro = 540 * min(1, x) ** 1.6
        abre = -17 * suave((t - 1.15) / .4)
        if t > 1.98:                         # caida
            y = (t - 1.98) / (T - 1.98)
            dy, giro = -1150 * (1 - y ** 1.7), 540 + 360 * y
        return giro, dy, abre, 0
    s = t - T
    fin = 1 - suave((s - 1.35) / .5)         # todo queda exactamente en su lugar antes de que empiece otra vez
    dy = 26 * exp(-6.5 * s) * sin(22 * s) * fin
    giro = 900 + 180 * (1 - exp(-4.2 * s)) + 180 * exp(-4.2 * s) * (1 - fin)
    abre = (-17 * exp(-26 * s) + 40 * exp(-5.2 * s) * sin(15 * s)) * fin
    return giro, dy, abre, 9 * exp(-8 * s) * sin(30 * s) * fin


MODOS = {'gira': (gira, 4), 'golpe': (golpe, 5)}


def cuadro(f, i):
    a, b = f(i / FPS), f((i + .5) / FPS)
    mueve = max(abs(a[1] - b[1]), abs(a[2] - b[2]), abs(a[3] - b[3])) * K
    n = 1 if mueve < 1 else 4 if mueve < 6 else 14   # desenfoque natural solo en lo que va rapido
    return (sum(dibuja(*f((i + .5 * j / n) / FPS)) for j in range(n)) / n).round().astype('uint8')


if __name__ == '__main__':
    sal, modo = sys.argv[1:3]
    paso = int(sys.argv[3]) if len(sys.argv) > 3 else 1
    f, dur = MODOS[modo]
    d = os.path.join(sal, modo)
    os.makedirs(d, exist_ok=True)
    for i in range(0, dur * FPS, paso):
        Image.fromarray(cuadro(f, i)).save(os.path.join(d, f'{i:03d}.png'), compress_level=1)
    print(modo, len(os.listdir(d)), 'cuadros')
