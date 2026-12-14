# Mezcla del tráiler de 15 s «Aquí sí se paga con pasos».
# Uso: python3 scripts/t15_mezcla.py <carpeta-wav> <eventos.json> <salida.wav>
# <carpeta-wav>: 989.wav (Mixkit «Gimme that Groove!») y efectos Mixkit por número, todos a 48 kHz estéreo.
# Música: del cuadro 0 al CORTE suena 67,02 s → (el golpe de 70,02 s cae en el cuadro 90); silencio hasta
# VUELVE, donde vuelve el mismo golpe (70,02 s) para el cierre. Cada letra que gira suma un «clac».
import json, sys
import numpy as np, scipy.io.wavfile as wf

W, EV, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
SR, FPS, DUR = 48000, 30, 15.0
ev = json.load(open(EV))
N = int(SR * DUR)
mix = np.zeros((N, 2))


def load(n):
    sr, x = wf.read(f'{W}/{n}.wav')
    x = x.astype(float) / 32768
    return x if x.ndim == 2 else np.stack([x, x], 1)


cache = {}


def S(n):
    if n not in cache:
        cache[n] = load(n)
    return cache[n]


def resample(x, rate):
    if rate == 1:
        return x
    idx = np.arange(0, len(x) - 1, rate)
    i0 = idx.astype(int)
    fr = (idx - i0)[:, None]
    return x[i0] * (1 - fr) + x[i0 + 1] * fr


def put(x, t, g_db, pan=0.0):
    i = int(round(t * SR))
    if i < 0:
        x = x[-i:]
        i = 0
    x = x[: max(0, N - i)]
    g = 10 ** (g_db / 20)
    lr = np.array([min(1, 1 - pan), min(1, 1 + pan)])
    mix[i : i + len(x)] += x * g * lr


def sfx(n, t, g=-6, align='peak', pre=None, length=None, rate=1.0, pan=0.0, fade=0.04):
    x = resample(S(n), rate)
    if length:
        x = x[: int(length * SR)].copy()
        k = int(fade * SR)
        x[-k:] *= np.linspace(1, 0, k)[:, None]
    if align == 'peak':
        off = int(np.abs(x).mean(1).argmax()) if pre is None else int(pre * SR)
    else:
        off = 0
    put(x, t - off / SR, g, pan)


# ---------- música ----------
mus = S('989')
corte, vuelve = ev['corte'] / FPS, ev['vuelve'] / FPS
A0 = 70.02 - 3.0
seg1 = mus[int(A0 * SR) : int((A0 + corte) * SR)].copy()
k = int(0.012 * SR)
seg1[:k] *= np.linspace(0, 1, k)[:, None]
seg1[-k:] *= np.linspace(1, 0, k)[:, None]
musica = np.zeros((N, 2))
musica[: len(seg1)] += seg1
seg2 = mus[int((70.02 - 0.004) * SR) : int((70.02 + DUR - vuelve) * SR)].copy()
seg2[:int(0.004 * SR)] *= np.linspace(0, 1, int(0.004 * SR))[:, None]
fo = int(0.7 * SR)
seg2[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
i2 = int((vuelve - 0.004) * SR)
musica[i2 : i2 + len(seg2)] += seg2[: N - i2]
mix += musica * 10 ** (-3 / 20)

# ---------- clacs del tablero ----------
rng = np.random.default_rng(7)
letras = ev['letras']
cuenta = {}
for f in letras:
    cuenta[f] = cuenta.get(f, 0) + 1
for f, n in cuenta.items():
    t = f / FPS
    capas = min(n, 6)
    for j in range(capas):
        dt = rng.uniform(0, 0.028)
        base = -14 if corte <= t < vuelve else -19
        g = base - 8 * np.log10(capas) + rng.uniform(-2.5, 1.5)
        pan = rng.uniform(-0.45, 0.45)
        r = rng.uniform(0.92, 1.18)
        sfx('216', t + dt, g, rate=r, pan=pan)
        sfx('1119', t + dt + 0.004, g - 6, rate=r * 1.05, pan=pan)

# ---------- la paleta grande (tarjeta) ----------
for f in ev['paginas']:
    t = f / FPS
    sfx('216', t + 0.10, -8, rate=0.62)
    sfx('1365', t + 0.10, -16, rate=0.72, length=0.12)

# ---------- golpes y detalles ----------
sfx('1492', 12 / FPS + 0.25, -20, pre=0.3)            # Baifo entra
gp = ev['giroPasos'] / FPS
sfx('3005', gp + 0.25, -14)                      # PLATA → PASOS
sfx('2357', gp + 8 / FPS + 0.05, -13)                     # Baifo festeja
sfx('2358', gp + 13 / FPS, -18, rate=1.1)
sfx('1490', 3.0, -15, pre=0.45)                       # aspirada hacia el golpe
sfx('2902', 3.0, -13, pre=0.06, length=1.6)           # golpe: aparecen los precios
for k, (f0) in enumerate([90, 151, 213]):             # cae el precio en pasos
    sfx('3005', (f0 + 30) / FPS, -17, pan=0.2 * (-1) ** k)
for f in ev['monedas']:                               # monedas desde los pasos de Baifo
    sfx('1999', f / FPS, -13)
sfx('1131', ev['monedas'][-1] / FPS + 0.05, -22, length=0.6)
# silencio: Baifo se congela
sfx('2358', corte + 0.02, -15, rate=0.8)
# golpe final
sfx('1490', vuelve, -14, pre=0.4)
sfx('2908', vuelve, -6, pre=0.05)
sfx('3062', vuelve + 0.05, -15)
sfx('2183', vuelve + 6 / FPS, -15)                    # Camina y gana
sfx('2357', vuelve + 14 / FPS + 0.1, -19, pan=-0.3)   # tiendas
sfx('2357', vuelve + 19 / FPS + 0.1, -19, rate=1.1, pan=0.3)

pk = np.abs(mix).max()
if pk > 0.98:
    mix *= 0.98 / pk
wf.write(OUT, SR, (mix * 32767).astype(np.int16))
print('ok', OUT, 'pico', round(pk, 3))
