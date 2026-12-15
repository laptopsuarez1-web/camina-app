# Mezcla del video «Ruta del mes» (Ruta30). Uso:
#   python3 scripts/mezcla_ruta.py <carpeta-wav> <salida.wav>
# <carpeta-wav>: música (33s = «Motivating Mornings» de Mixkit llevada a 120 BPM con atempo=0.991736) y efectos de Mixkit por número, en wav 48 kHz estéreo.
# Luego: ffmpeg -i salida.wav -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 public/ruta/mezcla.wav
import sys, subprocess
import numpy as np

W, OUT = sys.argv[1], sys.argv[2]
SR, FPS, DUR = 48000, 30, 877 / 30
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


# El video creció 67 cuadros con el premio (cuadros 150-245): todo lo que estaba desde el toque (178) se corre.
CORRE = 67


def sfx(n, fr, g=-6, pre=None, length=None, rate=1.0, pan=0.0, fade=0.04, nuevo=False):
    if not nuevo and fr >= 178:
        fr += CORRE
    t = fr / FPS
    x = resample(S(n), rate)
    if length:
        x = x[: int(length * SR)].copy()
        k = int(fade * SR)
        x[-k:] *= np.linspace(1, 0, k)[:, None]
    off = int(np.abs(x).mean(1).argmax()) if pre is None else int(pre * SR)
    put(x, t - off / SR, g, pan)


# Música: por defecto «Motivating Mornings» (33s) a 120 BPM desde el pulso 8: rompe en el cuadro 225 (caen los
# locales) y las trompetas (pulso 55) entran con el cierre, cuadro 705.
# Otra canción: python3 scripts/mezcla_ruta.py <wav> <salida> <id> <segundo-de-inicio> [dB-inicio-suave]
MUS = sys.argv[3] if len(sys.argv) > 3 else '33s'
S0 = float(sys.argv[4]) if len(sys.argv) > 4 else 0.4918 + 0.5 * 8
INTRO_DB = float(sys.argv[5]) if len(sys.argv) > 5 else 2.5
INTRO_S = float(sys.argv[6]) if len(sys.argv) > 6 else 7.5
m = S(MUS)[int(S0 * SR): int((S0 + DUR) * SR)].copy()
k0 = int(0.01 * SR)
m[:k0] *= np.linspace(0, 1, k0)[:, None]
k1 = int(1.2 * SR)
m[-k1:] *= np.linspace(1, 0, k1)[:, None] ** 1.5
g = np.ones(len(m))
g[: int(INTRO_S * SR)] = 10 ** (INTRO_DB / 20)
g = np.convolve(g, np.ones(int(0.05 * SR)) / int(0.05 * SR), 'same')
put(m * g[:, None], 0.0, -3.0)

# apertura
sfx('3062', 4, -20)
sfx('1492', 6, -20, pre=0.3)
sfx('2183', 12, -17)
sfx('2357', 36, -19)
# la app
sfx('1490', 75, -15, pre=0.45)
sfx('1492', 140, -22, rate=1.4, pre=0.05)
sfx('1119', 178, -12, rate=1.1)
sfx('1492', 186, -18, pre=0.3)
for i, fr in enumerate([193, 223, 253]):
    sfx('2358', fr, -14, rate=1.0 + 0.06 * i, pan=(-0.25, 0.25, 0)[i])
sfx('3062', 273, -18)
# el premio y el local destacado (cuadros nuevos)
sfx('2183', 150, -16, nuevo=True)
sfx('3062', 156, -17, nuevo=True)
sfx('2183', 200, -17, nuevo=True)
sfx('2357', 206, -17, nuevo=True)
sfx('3062', 411, -15, nuevo=True)
sfx('2358', 414, -15, rate=1.15, nuevo=True)
# el camino
sfx('1490', 330, -15, pre=0.45)
sfx('2183', 358, -16)
# la visita
sfx('1490', 405, -16, pre=0.45)
sfx('1119', 413, -12, rate=1.1)
for i, fr in enumerate([440, 446, 453, 460]):
    sfx('1117', fr, -16, rate=1.0 + 0.05 * i, pan=0.1 * ((-1) ** i))
sfx('1119', 475, -12, rate=1.1)
sfx('3005', 480, -15)
sfx('1492', 495, -20, pre=0.3)
sfx('1999', 500, -12)
sfx('2183', 504, -17)
# completa y álbum
sfx('1492', 555, -20, pre=0.3)
sfx('3062', 560, -18)
sfx('1999', 575, -13, rate=1.05)
sfx('2357', 590, -18, pan=-0.2)
sfx('2357', 598, -18, rate=1.1, pan=0.2)
sfx('1492', 645, -20, pre=0.3)
for i, fr in enumerate([650, 657, 664]):
    sfx('2358', fr, -16, rate=1.0 + 0.05 * i, pan=(-0.2, 0.2, 0)[i])
# cierre
sfx('2908', 705, -9, pre=0.05)
sfx('3062', 709, -16)
sfx('2183', 713, -15)
sfx('2358', 731, -17)
sfx('2357', 737, -19, pan=-0.3)
sfx('2357', 742, -19, rate=1.1, pan=0.3)

peak = np.abs(mix).max()
mix = mix / max(1.0, peak / 0.95)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', OUT], input=mix.astype(np.float32).tobytes(), check=True)
print('ok', OUT, 'pico', round(float(peak), 3))
