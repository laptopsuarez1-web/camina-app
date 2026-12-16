# Mezcla del video «Así funciona Camina» igual al v4 (V4Actual). Uso:
#   python3 scripts/mezcla_v4a.py <carpeta-wav> <salida.wav>
# <carpeta-wav>: m836.wav (Mixkit 836 «Let's Move», 120 BPM, pulsos en 16,02 + k·0,5 s) y efectos de Mixkit por número,
# todo en wav 48 kHz estéreo. Luego: ffmpeg -i salida.wav -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 public/asi/mezcla.wav
# Música: cuadros 0-660 = canción 13,02-35,02 s (rompe en el cuadro 90, la meta cumplida); cuadros 660-1155 =
# canción 82,02-98,52 s (el golpe final de la canción, 96,03 s, cae en el cuadro 1080 con el «Descárgala gratis»).
# Efectos en los mismos momentos que el v4.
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


A = tramo(13.02, 35.02 + 0.03)
B = tramo(82.02, 82.02 + DUR - 22.0)
A[:int(0.4 * SR)] *= np.linspace(0, 1, int(0.4 * SR))[:, None]
A[-XF:] *= np.linspace(1, 0, XF)[:, None]
B[:XF] *= np.linspace(0, 1, XF)[:, None]
musica = np.zeros((N, 2))
musica[: len(A)] += A
i = int(22.0 * SR)
musica[i: i + len(B)] += B[: N - i]
g = np.ones(N)
g[: int(3.0 * SR)] = 10 ** (2.0 / 20)
musica *= g[:, None]
mix += musica * 10 ** (-3 / 20)


# ---------- efectos (cuadros) ----------
def bez(x1, y1, x2, y2):
    def f(t):
        lo, hi = 0.0, 1.0
        for _ in range(40):
            m = (lo + hi) / 2
            x = 3 * (1 - m) ** 2 * m * x1 + 3 * (1 - m) * m * m * x2 + m ** 3
            lo, hi = (m, hi) if x < t else (lo, m)
        m = (lo + hi) / 2
        return 3 * (1 - m) ** 2 * m * y1 + 3 * (1 - m) * m * m * y2 + m ** 3
    return f


E = bez(0.45, 0, 0.25, 1)


def pasos(fr):
    if fr <= 10:
        return 0
    if fr <= 90:
        return 8000 * E((fr - 10) / 80)
    return 8000 + 432 * E(min(1, (fr - 90) / 18))


CRUCES, prev, fr = [], 0, 0.0
while fr < 130:
    k = int(pasos(fr) // 1000)
    if k > prev:
        CRUCES.append(fr)
        prev = k
    fr += 0.25

# acto 1: pasos → Puntos → canje en La Galera
sfx('1492', 8, -20, pre=0.3)
sfx('2183', 42, -17)
for k, c in enumerate(CRUCES):
    sfx('1999', c + 13, -21, rate=1.0 + 0.03 * k, pan=0.15 * ((-1) ** k))
sfx('2908', 90, -13, pre=0.05)
sfx('3062', 92, -18)
sfx('1490', 120, -15, pre=0.45)
sfx('2357', 146, -18)
sfx('1492', 180, -18, pre=0.3)
sfx('1119', 206, -12, rate=1.1)
sfx('1119', 226, -12, rate=1.1)
for k, d in enumerate([238, 243, 248, 253]):
    sfx('1117', d, -15, rate=1.0 + 0.05 * k, pan=0.1 * ((-1) ** k))
    sfx('2357', d + 3, -22, rate=1.0 + 0.06 * k)
sfx('1119', 266, -11, rate=1.15)
sfx('3005', 272, -13)
sfx('1492', 286, -19, pre=0.3)
sfx('1999', 298, -12)
sfx('3062', 300, -16)
sfx('2358', 300, -18)
sfx('1490', 388, -13, pre=0.45)
# acto 2: locales y premios
sfx('2908', 390, -12, pre=0.05)
sfx('2183', 394, -17)
for k in range(0, 23, 3):
    sfx('2357', 398 + k * 1.1, -23, rate=0.95 + 0.04 * (k % 5), pan=0.2 * ((-1) ** k))
sfx('1492', 466, -18, pre=0.3)
sfx('1490', 476, -16, pre=0.45)
for k, c in enumerate([556, 586, 614]):
    sfx('1492', c, -17, pre=0.3, pan=0.2 * ((-1) ** k))
    sfx('2358', c + 10, -19)
sfx('1490', 656, -13, pre=0.45)
# acto 3: comunidad
sfx('2908', 660, -12, pre=0.05)
for k, s0 in enumerate([0, 45, 80, 120, 162, 197, 227, 257]):
    if k:
        sfx('1492', 660 + s0 - 2, -18, pre=0.3, pan=0.15 * ((-1) ** k))
    if k < 7:
        sfx('2358', 660 + s0 + (16 if k == 0 else 7) + 4, -20, rate=1.0 + 0.04 * k)
sfx('1490', 956, -12, pre=0.45)
# cierre
sfx('2183', 966, -16)
sfx('2358', 970, -17)
sfx('2357', 1002, -19)
sfx('2908', 1080, -9, pre=0.05)
sfx('3062', 1082, -16)
sfx('2357', 1086, -19, pan=-0.3)
sfx('2357', 1091, -19, rate=1.1, pan=0.3)

out = np.clip(mix, -1, 1).astype(np.float32)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', OUT], input=out.tobytes(), check=True)
print('ok', OUT, round(DUR, 2), 's')
