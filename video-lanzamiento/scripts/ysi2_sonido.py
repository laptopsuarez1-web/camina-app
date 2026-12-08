# Banda sonora de «¿Y si cada paso contara?» v2.
# Base: el audio de la v1 tal cual (música «Rubric» de Philip Glass, usada con permiso, con sus clics de proyector en cada
# corte): la v2 conserva exactamente los mismos cortes, así todo sigue cayendo en su lugar. El archivo original de la música
# no está, por eso se toma del video v1 exportado (public/audio/fuente/ysi-v1.mp4, no se sube a GitHub).
# Encima: un clic de tecla por cada letra que se escribe (frases y tarjeta), un toque por cada local que aparece y el
# brillo del logo. Uso: python3 scripts/ysi2_sonido.py  ->  public/audio/ysi2-mezcla.wav
import sys, os, io, json, subprocess
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
import soundfile as sf
from sintes import SR, place, filt, blip, brillo_logo, reverb

DUR = 35.0
N = int(SR * DUR)
L = json.load(open('public/audio/ysi2-linea.json'))
F = lambda fr: fr / 30
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'public/audio/fuente/ysi-v1.mp4', '-vn', '-ac', '2', '-ar', str(SR), '-f', 'wav', '-'], capture_output=True).stdout
base, _ = sf.read(io.BytesIO(raw))
base = base[:N]
if len(base) < N:
    base = np.vstack([base, np.zeros((N - len(base), 2))])

rng = np.random.default_rng(11)

def tecla(g=0.1):
    # tecla mecánica: chasquido brillante muy corto + golpe grave suave, con variación en cada letra
    n = int(0.045 * SR)
    tt = np.arange(n) / SR
    f0 = 2600 * (0.85 + 0.3 * rng.random())
    chasq = filt(rng.normal(0, 1, n), 2200, 'high') * np.exp(-tt * 900)
    tono = np.sin(2 * np.pi * f0 * tt) * np.exp(-tt * 260) * 0.35
    golpe = np.sin(2 * np.pi * (170 + 40 * rng.random()) * tt) * np.exp(-tt * 140) * 0.5
    x = (chasq + tono + golpe) * (0.75 + 0.5 * rng.random())
    pan = 0.15 * (rng.random() - 0.5)
    return np.stack([x * (1 - pan), x * (1 + pan)], 1) * g

sfx = np.zeros((N, 2))
for fr in L['letras']:
    place(sfx, tecla(0.11), F(fr) + 0.004 * rng.random())
for fr in L['tarjeta']:
    place(sfx, tecla(0.09), F(fr))
for fr in L['logos']:
    place(sfx, blip(2000 + 120 * rng.random(), 0.035, 0.03), F(fr))
place(sfx, brillo_logo(0.05), F(L['camina']))
sfx = sfx + reverb(sfx, 0.6, 0.08, 7000, seed=3) * 0.0  # seco: las letras se sienten cerca

# un poco de aire arriba para la base (venía de un archivo comprimido)
aire = filt(base, 6000, 'high') * 0.18
mezcla = base + aire + sfx * 0.9
mezcla = mezcla / np.abs(mezcla).max() * 0.92
sf.write('public/audio/ysi2-mezcla.wav', mezcla.astype(np.float32), SR)
print('ok', len(L['letras']), 'letras')
