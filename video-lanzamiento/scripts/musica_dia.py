# Música de «Un día de canjes» (30 s, 90 BPM = un tiempo cada 20 cuadros a 30 fps).
# Mismas piezas del v6 (golpe/impacto, braam, taiko, cuerdas, ritmo de marca) + sonido de monedas.
# Golpes de canje: 120, 240, 360. Ráfaga de locales 440-548. Silencio 560-588. GOLPE FINAL 590. CAMINA 690, Y GANA 710, logo 750.
import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
DUR = 30.0
N = int(SR * DUR)
t = np.arange(N) / SR
rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N); D = np.zeros(N)

def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def place(buf, x, at, g=1.0):
    i = int(at * SR)
    if i >= N: return
    n = min(len(x), N - i); buf[i:i + n] += x[:n] * g
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def fr(f): return f / 30.0
def saw(f, tt): return 2 * ((f * tt) % 1) - 1

# ---------- piezas ----------
def latido(g=1.0):
    out = np.zeros(int(0.7 * SR))
    for at, a in ((0, 1.0), (0.24, 0.7)):
        n = int(0.3 * SR); tt = np.arange(n) / SR
        s = np.sin(2 * np.pi * (55 - 15 * tt / 0.3) * tt) * np.exp(-tt * 14) * a
        i = int(at * SR); out[i:i + n] += s
    return out * g

def impacto(g=1.0, d=3.0):
    n = int(d * SR); tt = np.arange(n) / SR
    f0 = 90 * np.exp(-tt * 6) + 32
    sub = np.sin(2 * np.pi * np.cumsum(f0) / SR) * np.exp(-tt * 1.6)
    ruido = lp(rng.standard_normal(n), 1800) * np.exp(-tt * 9) * 0.5
    golpe = rng.standard_normal(n) * np.exp(-tt * 60) * 0.35
    return (sub * 0.9 + ruido + golpe) * g

def braam(g=1.0, d=3.2, raiz=38):
    n = int(d * SR); tt = np.arange(n) / SR
    env = np.minimum(1, tt / 0.04) * np.exp(-tt * 0.9)
    s = np.zeros(n)
    for m, a in ((raiz, 1.0), (raiz + 7, 0.6), (raiz + 12, 0.7), (raiz + 19, 0.25)):
        for det in (-0.12, 0, 0.13):
            s += saw(hz(m + det), tt) * a
    s = lp(s, 700, 4) * env
    # un poco de saturación
    s = np.tanh(s * 0.6)
    return s * g

def taiko(g=1.0, grave=True):
    n = int(0.9 * SR); tt = np.arange(n) / SR
    f0 = (140 if grave else 220) * np.exp(-tt * 9) + (60 if grave else 110)
    s = np.sin(2 * np.pi * np.cumsum(f0) / SR) * np.exp(-tt * (5 if grave else 9))
    s += lp(rng.standard_normal(n), 2500) * np.exp(-tt * 40) * 0.4
    return s * g

def tic(g=1.0):
    n = int(0.05 * SR); tt = np.arange(n) / SR
    return bp(rng.standard_normal(n), 2500, 6000) * np.exp(-tt * 120) * g

def cuerda(f, d, g=1.0):
    n = int(d * SR); tt = np.arange(n) / SR
    s = sum(saw(f * (1 + det), tt) for det in (-0.004, 0, 0.005))
    env = np.minimum(1, tt / 0.01) * np.exp(-tt * 7)
    return lp(s, 2200) * env * g

def subida(a, b, g=0.15):
    n = int((b - a) * SR); tt = np.arange(n) / SR; p = tt / (b - a)
    ruido = hp(rng.standard_normal(n), 800) * p ** 2.2
    tono = np.sin(2 * np.pi * np.cumsum(200 + 1400 * p ** 2) / SR) * p ** 3 * 0.35
    return (ruido + tono) * g

def reverso(d=0.5, g=0.2):
    n = int(d * SR); tt = np.arange(n) / SR
    return hp(rng.standard_normal(n), 1500) * (tt / d) ** 3 * g

def pad(notas, a, b, g=0.05, ataque=1.5):
    n = int((b - a) * SR); tt = np.arange(n) / SR
    env = np.minimum(1, tt / ataque) * np.minimum(1, (b - a - tt) / 2.0)
    s = np.zeros(n)
    for m in notas:
        vib = 1 + 0.003 * np.sin(2 * np.pi * 5.2 * tt + m)
        s += np.sin(2 * np.pi * np.cumsum(hz(m) * vib) / SR) + 0.3 * np.sin(2 * np.pi * np.cumsum(hz(m) * 2 * vib) / SR)
    return s * env * g


# ---------- monedas ----------
def ching(f, g=1.0, d=0.45):
    n = int(d * SR); tt = np.arange(n) / SR
    s = np.zeros(n)
    for p, a, k in ((1.0, 1.0, 14), (2.32, 0.55, 18), (4.25, 0.32, 24), (6.63, 0.18, 30)):
        s += np.sin(2 * np.pi * f * p * tt + rng.uniform(0, 6)) * a * np.exp(-tt * k)
    s += hp(rng.standard_normal(n), 5000) * np.exp(-tt * 220) * 0.5
    return s * g * 0.5

def monedas(at, dur=1.4, n=40, g=0.5, rebote=True):
    for i in range(n):
        u = rng.uniform(0, 1) ** 1.7
        tt = at + 0.02 + u * dur
        gg = g * (1 - 0.65 * u) * rng.uniform(0.5, 1.0)
        f = rng.uniform(2300, 4300)
        pan = rng.uniform(0.15, 0.85)
        c = ching(f, gg)
        place(L, c, tt, 1 - pan); place(R, c, tt, pan)
        if rebote and rng.uniform() < 0.5:
            c2 = ching(f * rng.uniform(0.97, 1.03), gg * 0.35, 0.25)
            dt = rng.uniform(0.06, 0.12)
            place(L, c2, tt + dt, 1 - pan); place(R, c2, tt + dt, pan)
    # brillo de monedas (ruido fino que baja)
    m = int(dur * SR); t2 = np.arange(m) / SR
    sh = hp(rng.standard_normal(m), 6000) * np.exp(-t2 * 2.2 / dur) * g * 0.08
    place(L, sh, at); place(R, sh[::-1] * 0 + sh, at + 0.01)

def latigo(g=0.25, d=0.28):  # entrada rápida de escena
    n = int(d * SR); tt = np.arange(n) / SR; p = tt / d
    return bp(rng.standard_normal(n), 900, 7000) * (p ** 2) * np.exp(-np.maximum(0, p - 0.85) * 30) * g

# ---------- ritmo de marca (90 BPM, 20 cuadros por tiempo) ----------
def bombo(g=1.0):
    n = int(0.4 * SR); tt = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(120 * np.exp(-tt * 30) + 48) / SR) * np.exp(-tt * 9) * g
def palma(g=1.0):
    n = int(0.25 * SR); tt = np.arange(n) / SR
    return bp(rng.standard_normal(n), 900, 3500) * (np.exp(-tt * 28) + 0.5 * np.exp(-np.maximum(0, tt - 0.012) * 30) * (tt > 0.012)) * g
def platillo(g=1.0):
    n = int(0.08 * SR); tt = np.arange(n) / SR
    return hp(rng.standard_normal(n), 7000) * np.exp(-tt * 60) * g
def bajo(f, d, g=1.0):
    n = int(d * SR); tt = np.arange(n) / SR
    return lp(saw(f, tt) + np.sin(2 * np.pi * f * tt), 500) * np.minimum(1, tt / 0.005) * np.exp(-tt * 3) * g
RAIZ = [38, 38, 36, 34]
def ritmo(a, b, g=1.0, palmas=True):
    for f in range(a, b, 20):
        bar = int((f - a) / 80)
        place(D, bombo(0.75 * g), fr(f))
        if palmas and ((f - a) // 20) % 2 == 1: place(D, palma(0.35 * g), fr(f))
        place(D, platillo(0.22 * g), fr(f + 10))
        r = RAIZ[bar % 4]
        place(L, bajo(hz(r), 0.3, 0.16 * g), fr(f + 10)); place(R, bajo(hz(r), 0.3, 0.16 * g), fr(f + 10))

# ---------- dron ----------
dron = (np.sin(2 * np.pi * hz(26) * t) + 0.6 * np.sin(2 * np.pi * hz(38) * t * 1.001) + 0.25 * saw(hz(50), t))
dron = lp(dron, 400) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.18 * t))
dg = np.interp(t, [0, 1.5, fr(80), fr(440), fr(558), fr(560), 30], [0.03, 0.08, 0.1, 0.12, 0.16, 0, 0])
L += dron * dg; R += dron * dg * 0.95

# ---------- inicio: UN DÍA / DE CANJES ----------
place(D, latido(0.5), 0.05)
place(D, impacto(0.75, 2.2), fr(12)); place(L, braam(0.1, 1.6), fr(12)); place(R, braam(0.1, 1.6), fr(12))
place(D, impacto(0.85, 2.4), fr(40)); place(L, braam(0.13, 1.8), fr(40)); place(R, braam(0.13, 1.8), fr(40))
for i, f in enumerate([60, 66, 71, 75, 78]): place(D, tic(0.35 + i * 0.07), fr(f))
place(L, reverso(0.35, 0.22), fr(80) - 0.35); place(R, reverso(0.35, 0.22), fr(80) - 0.35)

# ---------- ritmo de marca durante el día ----------
ritmo(80, 440, 0.9)

# ---------- cuerdas en semicorcheas (cada 5 cuadros) de 80 a 560, suben de a poco ----------
patron = [50, 57, 62, 57, 53, 57, 62, 65]
acordes = [0, 0, -2, -4]
for k in range(int((560 - 80) / 5)):
    f = 80 + k * 5
    compas = int((f - 80) / 80)
    m = patron[k % 8] + acordes[compas % 4]
    g = np.interp(f, [80, 300, 440, 560], [0.04, 0.07, 0.11, 0.19])
    place(L if k % 2 else R, cuerda(hz(m), 0.3, g), fr(f))
    if f >= 440: place(R if k % 2 else L, cuerda(hz(m + 12), 0.2, g * 0.5), fr(f))

# ---------- cada canje: entra, el aro se tensa, GOLPE con lluvia de monedas ----------
for S in (80, 200, 320):
    if S > 80:
        place(L, latigo(0.3), fr(S) - 0.28); place(R, latigo(0.3), fr(S) - 0.27)
    place(L, subida(fr(S + 6), fr(S + 40), 0.1), fr(S + 6)); place(R, subida(fr(S + 6), fr(S + 40), 0.1), fr(S + 6))
    for i, f in enumerate([S + 22, S + 29, S + 34, S + 37, S + 39]): place(D, tic(0.3 + i * 0.06), fr(f))
    G = S + 40
    place(D, impacto(1.05, 3.0), fr(G)); place(L, braam(0.24, 2.4), fr(G)); place(R, braam(0.23, 2.4), fr(G))
    monedas(fr(G), dur=1.5, n=44, g=0.55)
    for i, m in enumerate([74, 78, 81]):
        n = int(1.6 * SR); tt = np.arange(n) / SR
        s_ = np.sin(2 * np.pi * hz(m) * tt) * np.exp(-tt * 2.6) * 0.06
        place(L, s_, fr(G) + 0.05 + i * 0.07); place(R, s_, fr(G) + 0.06 + i * 0.07)
# entradas a los paseos (corte con latigazo)
for P in (160, 280, 400):
    place(L, latigo(0.22), fr(P) - 0.28); place(R, latigo(0.22), fr(P) - 0.27)
    for f in range(P, P + 40, 10): place(D, tic(0.12), fr(f + 5))

# ---------- ráfaga de locales ----------
RAF = [440, 456, 472, 488, 500, 512, 522, 532, 540, 548]
place(D, impacto(0.8, 2.0), fr(440)); place(L, braam(0.12, 1.6), fr(440)); place(R, braam(0.12, 1.6), fr(440))
for i, f in enumerate(RAF):
    place(D, taiko(0.6 + i * 0.04), fr(f)); place(D, tic(0.35), fr(f))
    monedas(fr(f), dur=0.35, n=6, g=0.3, rebote=False)
for f in range(440, 552, 10): place(D, platillo(0.15), fr(f + 5))
place(D, impacto(0.6, 1.5), fr(532))
place(L, subida(fr(510), fr(560), 0.2), fr(510)); place(R, subida(fr(510), fr(560), 0.2), fr(510))

# ---------- GOLPE FINAL (590) y esperanza (Re mayor) ----------
place(D, impacto(1.3, 4.0), fr(590)); place(L, braam(0.34, 3.0), fr(590)); place(R, braam(0.32, 3.0), fr(590))
monedas(fr(590), dur=3.4, n=130, g=0.6)
place(L, pad([50, 57, 62, 66, 69], fr(592), DUR, 0.035, 2.5), fr(592))
place(R, pad([50, 57, 62, 66, 74], fr(592), DUR, 0.035, 2.5), fr(592))
ritmo(600, 750, 0.85)
for f in (690, 710):
    place(D, taiko(0.9), fr(f)); place(D, impacto(0.55, 1.4), fr(f))
    place(L, cuerda(hz(62), 0.5, 0.12), fr(f)); place(R, cuerda(hz(69), 0.5, 0.12), fr(f))
place(L, subida(fr(728), fr(750), 0.13), fr(728)); place(R, subida(fr(728), fr(750), 0.13), fr(728))
place(D, impacto(1.0, 3.5), fr(750))
monedas(fr(750), dur=1.4, n=40, g=0.45)
for i, m in enumerate([74, 78, 81, 86]):
    n = int(2.5 * SR); tt = np.arange(n) / SR
    s_ = np.sin(2 * np.pi * hz(m) * tt) * np.exp(-tt * 2.2) * 0.08
    place(L, s_, fr(752) + i * 0.09); place(R, s_, fr(753) + i * 0.09)
for i, m in enumerate([81, 86, 90]):
    n = int(2.0 * SR); tt = np.arange(n) / SR
    s_ = np.sin(2 * np.pi * hz(m) * tt) * np.exp(-tt * 2.5) * 0.06
    place(L, s_, fr(792) + i * 0.08); place(R, s_, fr(793) + i * 0.08)
ritmo(760, 900, 0.65)
mel = [74, 78, 81, 78, 74, 76, 78, 81]
for i, m in enumerate(mel):
    n = int(0.5 * SR); tt = np.arange(n) / SR
    s_ = np.sin(2 * np.pi * hz(m) * tt) * np.exp(-tt * 5) * 0.07
    place(L, s_, fr(770 + i * 20)); place(R, s_, fr(770 + i * 20) + 0.01)

# ---------- sala ----------
ir = rng.standard_normal(int(2.6 * SR)) * np.exp(-np.arange(int(2.6 * SR)) / SR * 2.2) * 0.02
L = L + fftconvolve(L, ir)[:N] * 0.7; R = R + fftconvolve(R, ir[::-1])[:N] * 0.7
Dr = D + fftconvolve(D, ir)[:N] * 0.35
L += Dr; R += Dr
# silencio de verdad entre 560 y 588
sil = np.interp(t, [fr(560), fr(563), fr(584), fr(590)], [1, 0.04, 0.04, 1], left=1, right=1)
L *= sil; R *= sil
lt = latido(0.7); place(L, lt, fr(570)); place(R, lt, fr(570))
place(L, reverso(0.35, 0.35), fr(590) - 0.35); place(R, reverso(0.35, 0.35), fr(590) - 0.35)
fade = np.minimum(1, t / 0.05) * np.minimum(1, (DUR - t) / 1.8)
st = np.stack([L * fade, R * fade], 1)
st = np.tanh(st / np.max(np.abs(st)) * 1.4) / np.tanh(1.4) * 0.92
wavfile.write(sys.argv[1], SR, (st * 32767).astype(np.int16))
print('ok')
