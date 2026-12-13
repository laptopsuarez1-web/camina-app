# Mezcla del video «Así empiezas en Camina» (Registro30). Uso:
#   python3 scripts/mezcla_registro.py <carpeta-wav> <salida.wav>
# <carpeta-wav>: música (963 = «Just Keep Walking») y efectos de Mixkit por número, en wav 48 kHz estéreo.
# Luego: ffmpeg -i salida.wav -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 public/registro/mezcla.wav
import sys, subprocess
import numpy as np

W, OUT = sys.argv[1], sys.argv[2]
SR, FPS, DUR = 48000, 30, 30.0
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


B = lambda k: round(k * 16.405)
paso1, paso2, bienvenida, perfil, meta, permisos, paso3, aro, cierre = B(6), B(14), B(18), B(20), B(25), B(28), B(32), B(36), B(44)
cruces = [B(37), B(38), B(39), B(40), B(41)]

# Música: «Just Keep Walking» desde el pulso de 6,97 s (la canción crece justo cuando entra el Paso 1).
m = S('963')[int(6.97 * SR): int((6.97 + DUR) * SR)].copy()
k0 = int(0.01 * SR)
m[:k0] *= np.linspace(0, 1, k0)[:, None]
k1 = int(1.3 * SR)
m[-k1:] *= np.linspace(1, 0, k1)[:, None] ** 1.5
put(m, 0.0, -2.5)

# 0 · gancho
sfx('1492', 2, -18, pre=0.3)
for i, fr in enumerate([B(2), B(3), B(4)]):
    sfx('216', fr, -8, rate=0.75 + 0.06 * i, pan=(-0.25, 0.25, -0.2)[i])
    sfx('1365', fr, -20, rate=0.8, length=0.15)
sfx('2183', B(4) + 4, -14)
sfx('3005', B(5) + 2, -18)
# 1 · descarga
sfx('1490', paso1, -15, pre=0.45)
for i in range(6):
    sfx('1117', paso1 + 10 + 4 * i, -17, rate=1.0 + 0.05 * (i % 3), pan=0.1 * ((-1) ** i))
sfx('2357', paso1 + 24, -19, pan=-0.3)
sfx('2357', paso1 + 30, -19, rate=1.1, pan=0.3)
sfx('2183', paso1 + 40, -16)
sfx('1119', paso1 + 56, -12, rate=1.1)
sfx('3062', paso1 + 62, -22)
sfx('111', paso1 + 88, -14, length=1.2)
# 2 · crear la cuenta
sfx('1492', paso2, -15, pre=0.3)
for fr in [bienvenida, perfil, meta, permisos]:
    sfx('1492', fr, -24, rate=1.4, pre=0.05)
for fr in [B(18) - 14, perfil - 7, perfil + 44, perfil + 56, meta - 7, permisos - 9, permisos + 13, permisos + 43]:
    sfx('1119', fr, -13, rate=1.15)
for i in range(17):
    sfx('1117', perfil + 6 + 2 * i, -24, rate=1.0 + 0.06 * (i % 4), pan=0.12 * ((-1) ** i))
sfx('3005', permisos + 13 + 15, -15)
sfx('3005', permisos + 43 + 15, -15, rate=1.1)
# 3 · cómo contamos tus pasos
sfx('1490', paso3, -15, pre=0.45)
sfx('2183', paso3 + 12, -17, pan=-0.2)
sfx('2183', paso3 + 22, -17, pan=0.2)
sfx('3062', paso3 + 30, -20)
sfx('1492', aro - 4, -16, pre=0.3)
for i, c in enumerate(cruces):
    sfx('1999', c, -12, rate=1.0 + 0.03 * i)
    sfx('3005', c + 12, -19, rate=1.0 + 0.05 * i, pan=(i - 2) * 0.15)
sfx('2357', cruces[4] + 8, -17, pan=-0.2)
sfx('2357', cruces[4] + 20, -17, rate=1.1, pan=0.2)
# cierre
sfx('2908', cierre, -6, pre=0.05)
sfx('3062', cierre + 4, -16)
sfx('2183', cierre + 4, -15)
sfx('2358', cierre + 14, -17)
sfx('2357', cierre + 18, -19, pan=-0.3)
sfx('2357', cierre + 23, -19, rate=1.1, pan=0.3)

peak = np.abs(mix).max()
mix = mix / max(1.0, peak / 0.95)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', OUT], input=mix.astype(np.float32).tobytes(), check=True)
print('ok', OUT, 'pico', round(float(peak), 3))
