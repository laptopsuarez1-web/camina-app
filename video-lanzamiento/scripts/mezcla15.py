# Mezclas de los reels de 15 s (semáforo, calculadora, juego). Uso:
#   python3 scripts/mezcla15.py <video> <carpeta-wav> <salida.wav>
# <carpeta-wav>: música y efectos de Mixkit por número, en wav 48 kHz estéreo.
import sys
import numpy as np, scipy.io.wavfile as wf

VIDEO, W, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
SR, FPS, DUR = 48000, 30, 15.0
N = int(SR * DUR)
mix = np.zeros((N, 2))
cache = {}


def S(n):
    if n not in cache:
        sr, x = wf.read(f'{W}/{n}.wav')
        x = x.astype(float) / 32768
        cache[n] = x if x.ndim == 2 else np.stack([x, x], 1)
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


def sfx(n, t, g=-6, pre=None, length=None, rate=1.0, pan=0.0, fade=0.04):
    x = resample(S(n), rate)
    if length:
        x = x[: int(length * SR)].copy()
        k = int(fade * SR)
        x[-k:] *= np.linspace(1, 0, k)[:, None]
    off = int(np.abs(x).mean(1).argmax()) if pre is None else int(pre * SR)
    put(x, t - off / SR, g, pan)


def musica(n, desde, hasta_video, g=-3, fin=0.03, en=0.0):
    """Toca la canción n desde `desde` (s de la canción) a partir del segundo `en` del video, hasta `hasta_video`."""
    m = S(n)[int(desde * SR): int((desde + hasta_video - en) * SR)].copy()
    k = int(fin * SR)
    m[-k:] *= np.linspace(1, 0, k)[:, None]
    k0 = int(0.006 * SR)
    m[:k0] *= np.linspace(0, 1, k0)[:, None]
    put(m, en, g)


F = lambda fr: fr / FPS
BT = 60 / 117.45 * FPS
K = lambda k: round(BT * k)

if VIDEO == 'semaforo':
    VERDE, MON, MAC, HEY, LOGO, FIN, GOLPE = K(4), [K(6), K(8), K(10)], K(12), K(16), K(20), K(24), K(28)
    musica('1077', 0.0, F(GOLPE) - 0.01)
    for fr in [6, 36]:
        sfx('216', F(fr), -15, rate=0.7)                       # espera (tok lento)
    sfx('2183', F(VERDE), -11)                                 # cambia a verde
    for i in range(7):
        sfx('1119', F(VERDE) + 0.02 + i * 0.075, -17, rate=1.25)  # tic-tic del verde
    for k in range(5, 12):
        sfx('216', F(K(k)), -22, rate=0.9 + 0.05 * (k % 2), pan=0.3)  # pasos de Baifo
    for fr in range(VERDE + 2, MON[2], 4):
        sfx('1119', F(fr), -31, rate=1.4)                      # contador
    for m in MON:
        sfx('1999', F(m), -11)
    for i, fr in enumerate(range(MON[2] + 6, MAC, 2)):
        sfx('1119', F(fr), -30 + i * 0.4, rate=1.3 + i * 0.01)  # carrera a 16.000
    sfx('1490', F(MAC), -15, pre=0.45)
    for fr in [MAC, HEY, LOGO]:
        sfx('3005', F(fr) + 0.05, -13)
        sfx('2357', F(fr + 12), -17)
    for fr in [MAC, HEY]:
        sfx('2358', F(fr + 17), -18, rate=1.1)
    sfx('3062', F(LOGO + 6), -16)
    sfx('1492', F(FIN + 4), -15, pre=0.3)
    sfx('2183', F(FIN + 10), -16)
    sfx('2357', F(FIN + 24), -19, pan=-0.3)
    sfx('2357', F(FIN + 29), -19, rate=1.1, pan=0.3)
    sfx('2908', F(GOLPE), -5, pre=0.05)
    sfx('3062', F(GOLPE) + 0.05, -17)

if VIDEO == 'calculadora':
    KC = lambda k: round(0.6 + BT * k)
    TOQUES = [KC(1), KC(1) + 5, KC(1) + 10, KC(2) + 2, KC(3), KC(3) + 8, KC(3) + 12, KC(4), KC(4) + 4, KC(5),
              KC(8) + 2, KC(9), KC(10), KC(12) + 2, KC(13), KC(14), KC(15), KC(16) + 2, KC(17), KC(17) + 6, KC(19)]
    RES = [KC(5), KC(10), KC(15)]
    PREMIO, FIN, GOLPE = KC(19), KC(21), KC(28)
    musica('610', 0.0, F(GOLPE) - 0.01)
    sfx('1492', F(6) + 0.2, -19, pre=0.3)                      # Baifo se asoma
    for i, fr in enumerate(TOQUES):
        sfx('1117', F(fr), -12, rate=1.0 + 0.04 * (i % 3), pan=0.15 * ((-1) ** i))   # tecla
        sfx('1119', F(fr), -22, rate=0.9)
    for fr in RES:
        sfx('1999', F(fr) + 0.03, -10)                          # moneda
        sfx('3005', F(fr), -15)
    sfx('2358', F(KC(13)) + 0.08, -15)                          # llega el amigo
    sfx('2357', F(PREMIO) + 0.05, -12)                          # aparece el premio
    sfx('3062', F(PREMIO) + 0.1, -18)
    sfx('1490', F(FIN + 6), -14, pre=0.45)                      # baja la calculadora
    sfx('2183', F(FIN + 10), -13)                               # Cuentas claras.
    sfx('2357', F(FIN + 26), -19, pan=-0.3)
    sfx('2357', F(FIN + 31), -19, rate=1.1, pan=0.3)
    sfx('2908', F(GOLPE), -5, pre=0.05)
    sfx('3062', F(GOLPE) + 0.05, -17)

if VIDEO == 'juego':
    B = lambda k: round(90 + BT * k)
    LLEGA = [B(2 * i) for i in range(1, 9)]
    META = LLEGA[-1]
    m = S('1147')[int(13.28 * SR): int((13.28 + DUR) * SR)].copy()
    fo = int(0.8 * SR)
    m[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
    put(m, 0.0, -3)
    sfx('1492', F(2), -16, pre=0.3)                           # entra la tarjeta
    for fr in [10, 30]:
        sfx('2183', F(fr + 3), -15)                           # 1. Camina. / 2. Gana.
    sfx('3005', F(55), -18)                                   # Fin de las instrucciones
    sfx('2358', F(57), -15)                                   # Baifo festeja
    sfx('1490', 3.0, -14, pre=0.45)
    sfx('2902', 3.0, -12, pre=0.06, length=1.6)               # golpe: el tablero
    for i, fr in enumerate(LLEGA):
        sfx('1492', F(fr - 11), -22, rate=1.3, pre=0.05)       # salto
        sfx('216', F(fr), -9, rate=0.6)                        # cae la ficha
        sfx('1365', F(fr), -21, rate=0.7, length=0.12)
    for i in [0, 1, 4]:
        sfx('1999', F(LLEGA[i]) + 0.04, -12)                  # +1
    for i in [2, 3]:
        sfx('1999', F(LLEGA[i]) + 0.04, -11)                  # +5
        sfx('3005', F(LLEGA[i]) + 0.02, -15)
    for i in [5, 6]:
        sfx('2357', F(LLEGA[i]) + 0.05, -13)                  # premios
    sfx('2908', F(META), -6, pre=0.05)                        # META
    sfx('3062', F(META) + 0.05, -14)
    sfx('1490', F(META + 16), -16, pre=0.4)
    sfx('2183', F(META + 20), -15)
    sfx('2357', F(META + 36), -19, pan=-0.3)
    sfx('2357', F(META + 41), -19, rate=1.1, pan=0.3)

pk = np.abs(mix).max()
if pk > 0.98:
    mix *= 0.98 / pk
wf.write(OUT, SR, (mix * 32767).astype(np.int16))
print('ok', OUT, 'pico', round(pk, 3))
