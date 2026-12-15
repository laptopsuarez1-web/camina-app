# Mezcla del video «Así funciona Camina» (Asi38). Uso:
#   python3 scripts/mezcla_asi.py <carpeta-wav> <salida.wav>
# <carpeta-wav>: m836.wav (Mixkit 836 «Let's Move», 120 BPM, pulsos en 16,02 + k·0,5 s) y efectos de Mixkit por número,
# todo en wav 48 kHz estéreo. Luego: ffmpeg -i salida.wav -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 public/asi/mezcla.wav
# Música: cuadros 0-600 = canción 12,02-32,02 s (rompe en el cuadro 120); cuadros 600-1155 = canción 80,02-98,52 s
# (el golpe final de la canción, 96,03 s, cae en el cuadro 1080 con el «Descárgala gratis»).
import sys, subprocess
import numpy as np

W, OUT = sys.argv[1], sys.argv[2]
SR, FPS, DUR = 48000, 30, 1155 / 30
N = int(SR * DUR)
mix = np.zeros((N, 2))
cache = {}


def S(n):
    if n not in cache:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{W}/{n}.wav', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout
        cache[n] = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)
    return cache[n]


def resample(x, rate):
    if rate == 1:
        return x
    idx = np.arange(0, len(x) - 2, rate)
    i0 = idx.astype(int)
    fr = (idx - i0)[:, None]
    return x[i0] * (1 - fr) + x[i0 + 1] * fr


def put(x, t, g_db, pan=0.0):
    i = int(round(t * SR))
    if i < 0:
        x = x[-i:]
        i = 0
    x = x[: max(0, N - i)]
    lr = np.array([min(1, 1 - pan), min(1, 1 + pan)])
    mix[i: i + len(x)] += x * 10 ** (g_db / 20) * lr


def sfx(n, fr, g=-6, pre=None, length=None, rate=1.0, pan=0.0, fade=0.04):
    t = fr / FPS
    x = resample(S(n), rate)
    if length:
        x = x[: int(length * SR)].copy()
        k = int(fade * SR)
        x[-k:] *= np.linspace(1, 0, k)[:, None]
    off = int(np.abs(x).mean(1).argmax()) if pre is None else int(pre * SR)
    put(x, t - off / SR, g, pan)


# ---------- música ----------
song = S('m836')
XF = int(0.03 * SR)


def tramo(a, b):
    return song[int(a * SR): int(b * SR)].copy()


A = tramo(12.02, 32.02 + 0.03)
B = tramo(80.02, 80.02 + DUR - 20.0)
A[:int(0.5 * SR)] *= np.linspace(0, 1, int(0.5 * SR))[:, None]
A[-XF:] *= np.linspace(1, 0, XF)[:, None]
B[:XF] *= np.linspace(0, 1, XF)[:, None]
musica = np.zeros((N, 2))
musica[: len(A)] += A
i = int(20.0 * SR)
musica[i: i + len(B)] += B[: N - i]
g = np.ones(N)
g[: int(4.0 * SR)] = 10 ** (2.0 / 20)  # la intro de la canción es suave
musica *= g[:, None]
mix += musica * 10 ** (-3 / 20)

# ---------- efectos ----------
# 0 · apertura: aro que cuenta y una moneda por cada 1.000 pasos
sfx('1492', 6, -20, pre=0.3)
sfx('2183', 8, -18)
CRUCES = [13, 21, 30, 40, 51, 63, 77, 96]  # cuadros en que el aro pasa cada 1.000 (Asi38.CRUCES)
for k, c in enumerate(CRUCES):
    sfx('1999', c, -21, rate=1.0 + 0.03 * k, pan=0.15 * ((-1) ** k))
sfx('1490', 106, -15, pre=0.45)
sfx('3062', 120, -20)
# 1 · tus pasos son Puntos
sfx('2357', 152, -17)
sfx('1999', 154, -16)
# 2 · mapa
sfx('1490', 234, -15, pre=0.45)
sfx('2358', 252, -19, pan=-0.2)
sfx('2358', 262, -20, rate=1.1, pan=0.2)
sfx('1492', 296, -21, pre=0.3)
# 3 · locales
sfx('1490', 354, -15, pre=0.45)
sfx('2183', 362, -17)
for k in range(0, 23, 3):
    sfx('2357', 363 + k * 1.2, -23, rate=0.95 + 0.04 * (k % 5), pan=0.2 * ((-1) ** k))
# 4 · canje en La Galera
sfx('1490', 444, -15, pre=0.45)
sfx('1119', 471, -12, rate=1.1)
sfx('1492', 473, -24, rate=1.4, pre=0.05)
sfx('1119', 495, -12, rate=1.1)
for k, d in enumerate([512, 517, 522, 527]):
    sfx('1117', d, -16, rate=1.0 + 0.05 * k, pan=0.1 * ((-1) ** k))
sfx('1119', 539, -11, rate=1.15)
sfx('3005', 543, -13)
sfx('1999', 546, -12)
sfx('3062', 548, -18)
# 5 · y mucho más
for fr in [600, 660, 720, 780, 840, 900]:
    sfx('1492', fr - 2, -19, pre=0.3)
sfx('1119', 777, -14, rate=1.1)
sfx('2183', 902, -18)
# cierre
sfx('1490', 954, -14, pre=0.45)
sfx('2183', 966, -16)
sfx('2358', 974, -17)
sfx('2908', 1080, -9, pre=0.05)
sfx('3062', 1082, -16)
sfx('2357', 1086, -19, pan=-0.3)
sfx('2357', 1091, -19, rate=1.1, pan=0.3)

out = np.clip(mix, -1, 1).astype(np.float32)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', OUT], input=out.tobytes(), check=True)
print('ok', OUT, round(DUR, 2), 's')
