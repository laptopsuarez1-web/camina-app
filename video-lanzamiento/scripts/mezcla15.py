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

if VIDEO == 'almanaque':
    b = lambda k: round(6.3 + 18.11 * k)
    SELLO = [b(3), b(5), b(7), b(9), b(11), b(13), b(16)]
    ARRANCA = [b(4), b(6), b(8), b(10), b(12), b(14)]
    CUENTA = [b(2)] + [t + 3 for t in ARRANCA[:5]] + [ARRANCA[5] + 4]
    PREMIO, FIN, GOLPE = b(17), b(19), b(23)
    musica('853', 0.0, F(GOLPE) - 0.01)
    sfx('1492', F(2), -16, pre=0.3)                           # entra el almanaque
    sfx('216', F(14), -14, rate=0.6)                          # Baifo se sienta
    for i in range(7):
        z = SELLO[i] - 2
        paso = 3 if i < 6 else 4
        for k, fr in enumerate(range(CUENTA[i], z, paso)):
            sfx('1119', F(fr), -30 + min(k, 8) * 0.5, rate=1.25 + 0.02 * k)  # cuentan los pasos
        if i < 6:
            sfx('1365', F(SELLO[i]), -15, rate=0.7, length=0.2)   # sello
            sfx('216', F(SELLO[i]), -11, rate=0.55)
            sfx('3005', F(SELLO[i]) + 0.05, -19, rate=1 + 0.05 * i)  # se llena el día
    for i, t in enumerate(ARRANCA):
        sfx('2368', F(t), -13, rate=1.05 + 0.04 * (i % 2), pan=0.25 * (1 if i % 2 == 0 else -1))  # se arranca la hoja
        sfx('1108', F(t) + 0.1, -19, rate=1.15)
    sfx('2357', F(ARRANCA[5] + 4), -17)                       # ¿Domingo?
    sfx('2902', F(SELLO[6]), -9, pre=0.06, length=1.4)        # sello del domingo
    sfx('1365', F(SELLO[6]), -13, rate=0.55, length=0.25)
    sfx('3062', F(SELLO[6]) + 0.05, -15)
    sfx('502', F(SELLO[6]) + 0.1, -21, pre=0.0, length=1.6, fade=0.5)  # festejo
    sfx('1999', F(PREMIO), -9)                                # +5 Puntos
    sfx('1131', F(PREMIO) + 0.08, -17)
    sfx('3062', F(PREMIO) + 0.1, -16)
    sfx('1490', F(FIN), -15, pre=0.4)                         # cierre
    sfx('2183', F(FIN + 10), -15)
    sfx('2357', F(FIN + 24), -19, pan=-0.3)
    sfx('2357', F(FIN + 29), -19, rate=1.1, pan=0.3)
    sfx('2908', F(GOLPE), -6, pre=0.05)

if VIDEO == 'podio':
    B = lambda k: round(1.35 + 13.93 * k)
    AH, SW1, SW2, GRUPO, META_G, FIN, GOLPE = B(8), B(12), B(16), B(20), B(24), B(25), B(30)
    musica('983', 0.0, F(GOLPE) - 0.01)
    for i, fr in enumerate([2, 6, 10]):
        sfx('2902', F(fr + 6), -20 + i * 2, pre=0.06, length=0.5, rate=1.3 - 0.1 * i)  # suben los bloques
    for k, fr in enumerate([14, 19, 24]):
        sfx('3005', F(fr + 3), -16, rate=1 + 0.08 * k)        # aparecen J, S y Baifo
    sfx('3062', F(28), -20)                                   # corona
    sfx('2357', F(40), -16)                                   # «Yo camino más»
    sfx('2357', F(AH), -14)                                   # ¿Ah, sí?
    for k in range(9, 16):
        sfx('216', F(B(k)), -20, rate=0.9 + 0.05 * (k % 2), pan=0.25 * (1 if k % 2 else -1))  # pasos de Baifo
    for fr in range(B(9), SW2 - 2, 3):
        sfx('1119', F(fr), -31, rate=1.3)                     # cuenta de pasos
    for t in [SW1, SW2]:
        sfx('1492', F(t - 8), -15, rate=1.2, pre=0.05)        # salto
        sfx('216', F(t + 4), -11, rate=0.6)                   # cae en el bloque
    sfx('3005', F(SW1 + 4), -15)
    sfx('2183', F(SW2 + 4), -10)                              # gana el 1.º
    sfx('3062', F(SW2 + 4), -14)                              # corona en la cabeza
    sfx('476', F(SW2 + 4), -19, pre=0.0, length=1.8, fade=0.6)  # festejo de la gente
    sfx('1490', F(GRUPO - 6), -15, pre=0.4)                   # pasa al grupo
    for k in range(6):
        sfx('3005', F(GRUPO + 4 + k * 4) + 0.03, -18, rate=0.95 + 0.06 * k, pan=-0.4 + 0.16 * k)  # amigos al aro
    for fr in range(GRUPO + 12, META_G - 2, 3):
        sfx('1119', F(fr), -32, rate=1.2 + (fr - GRUPO) * 0.006)  # se llena el aro
    sfx('2183', F(META_G), -12)                               # ¡Lo lograron juntos!
    sfx('2358', F(META_G) + 0.05, -15)
    sfx('1490', F(FIN), -15, pre=0.4)                         # cierre
    sfx('2183', F(FIN + 10), -15)
    sfx('2357', F(FIN + 24), -19, pan=-0.3)
    sfx('2357', F(FIN + 29), -19, rate=1.1, pan=0.3)
    sfx('2908', F(GOLPE), -6, pre=0.05)

if VIDEO == 'contador':
    BC = 15.325
    K = lambda k: round(120 + BC * k)
    CLICS = [round(0.3 + BC * k) for k in [1, 2, 3, 4, 4.5, 5, 5.5, 6, 6.25, 6.5, 6.75, 7, 7.25, 7.5]]
    QUEJA, DROP, CAMBIO, SOLO, FIN, GOLPE = CLICS[7] - 2, 120, K(8), K(12), K(14), K(19)
    musica('1140', 2.78, F(GOLPE) - 0.01)
    sfx('1492', F(2), -17, pre=0.3)                           # entra el contador
    for i, c in enumerate(CLICS):
        sfx('216', F(c), -10 + min(i, 6) * -0.3, rate=1.15 + 0.01 * i, pan=0.1)  # clic del contador
        sfx('1117', F(c) + 0.01, -19, rate=1.1)
    sfx('3005', F(QUEJA + 2), -16, rate=0.7)                  # te faltan...
    sfx('216', F(QUEJA + 4), -15, rate=0.5)                   # Baifo se sienta
    sfx('1490', F(DROP), -12, pre=0.35)                       # sale volando
    sfx('2902', F(DROP), -9, pre=0.06, length=1.4)            # golpe de la música
    sfx('1492', F(DROP + 4), -17, pre=0.05)                   # entra la pantalla
    sfx('2183', F(K(3)), -15)                                 # Camina los cuenta por ti
    for k in range(1, 14):
        sfx('216', F(K(k)), -24, rate=0.9 + 0.05 * (k % 2), pan=-0.6 + 0.09 * k)  # pasos de Baifo cruzando
    sfx('1490', F(CAMBIO - 6), -15, pre=0.35)                 # cambia a Actividad
    sfx('3005', F(CAMBIO + 2), -16)
    sfx('2358', F(SOLO), -15)                                 # Tú solo camina
    sfx('1490', F(FIN), -15, pre=0.4)                         # cierre
    sfx('2183', F(FIN + 10), -15)
    sfx('2357', F(FIN + 24), -19, pan=-0.3)
    sfx('2357', F(FIN + 29), -19, rate=1.1, pan=0.3)
    sfx('2908', F(GOLPE), -6, pre=0.05)

if VIDEO == 'tour':
    B = lambda k: round(16.02 * k)
    PARADA, FIN, GOLPE = [B(4), B(8), B(12), B(16), B(20)], B(22), B(27)
    musica('8', 0.58, F(GOLPE) - 0.01)
    sfx('1490', F(4), -17, pre=0.35)                          # se dibuja la línea
    for i in range(5):
        sfx('3005', F(8 + i * 5) + 0.03, -21, rate=0.9 + 0.07 * i)  # aparecen las paradas
    sfx('1492', F(B(3)), -16, pre=0.05)                       # entra el teléfono
    for i, t in enumerate(PARADA):
        for k in range(3):
            sfx('216', F(t - 24 + k * 8), -22, rate=0.95 + 0.05 * (k % 2), pan=-0.5 + 0.25 * i)  # Baifo camina
        sfx('111', F(t), -13, length=1.3, fade=0.4)           # ding de parada
        if i:
            sfx('1490', F(t) - 0.05, -18, pre=0.35, rate=1.15)  # cambia la pantalla
    sfx('1490', F(FIN), -15, pre=0.4)                         # cierre
    sfx('2183', F(FIN + 10), -15)
    sfx('2357', F(FIN + 24), -19, pan=-0.3)
    sfx('2357', F(FIN + 29), -19, rate=1.1, pan=0.3)
    sfx('2908', F(GOLPE), -6, pre=0.05)

if VIDEO == 'ruta':
    K = lambda k: round(120 + 18.11 * k)
    ABRE, DROP, OK, VUELVE, SELLOS, GANAS, FIN, GOLPE = K(-4), 120, K(3), K(5), [K(6), K(7), K(8)], K(9), K(12), K(17)
    musica('32', 34.59, F(GOLPE) - 0.01)
    sfx('1492', F(2), -16, pre=0.3)                           # entra el pasaporte
    sfx('1108', F(ABRE), -12, rate=0.9)                       # se abre la tapa
    for i in range(3):
        sfx('3005', F(ABRE + 16 + i * 9) + 0.03, -18, rate=0.9 + 0.08 * i)  # casillas
    sfx('1490', F(DROP - 4), -14, pre=0.35)                   # sale el pasaporte
    sfx('2902', F(DROP), -10, pre=0.06, length=1.2)           # golpe: el mapa de la ruta
    for k in range(1, 3):
        sfx('216', F(K(k)), -22, rate=0.95, pan=0.3 * (-1) ** k)
    sfx('2358', F(OK) + 0.05, -13)                            # ¡Visita confirmada!
    sfx('1490', F(VUELVE - 6), -15, pre=0.35)                 # vuelve el pasaporte
    for i, t in enumerate(SELLOS):
        sfx('1365', F(t), -12, rate=0.6, length=0.25)         # sello
        sfx('216', F(t), -10, rate=0.5)
        sfx('3005', F(t) + 0.06, -17, rate=1 + 0.08 * i)
    sfx('3062', F(SELLOS[2]) + 0.1, -16)
    for i in range(3):
        sfx('2357', F(GANAS + 6 + i * 6), -16, rate=1 + 0.07 * i, pan=-0.3 + 0.3 * i)  # insignia, día doble, boleto
    sfx('1490', F(FIN), -15, pre=0.4)                         # cierre
    sfx('2183', F(FIN + 10), -15)
    sfx('2357', F(FIN + 24), -19, pan=-0.3)
    sfx('2357', F(FIN + 29), -19, rate=1.1, pan=0.3)
    sfx('2908', F(GOLPE), -6, pre=0.05)

if VIDEO == 'vitrina':
    K = lambda k: round(120 + 15.325 * k)
    PAUSA, CAEN, APP, PERFIL, FIN, GOLPE = 74, [K(0), K(2), K(4)], K(6), K(10), K(14), K(19)
    musica('849', 7.35, F(GOLPE) - 0.01)
    sfx('1492', F(2), -16, pre=0.3)                           # entra la vitrina
    sfx('2357', F(30), -17)                                   # Que se note.
    for k, fr in enumerate([PAUSA, PAUSA + 4, PAUSA + 8]):
        sfx('1117', F(fr), -14 - k * 2, rate=1.0)             # se prende la luz
    for i, t in enumerate(CAEN):
        sfx('1492', F(t - 10), -20, rate=1.3, pre=0.05)       # cae la insignia
        sfx('2834', F(t), -9 - i, rate=1 + 0.06 * i, pan=-0.35 + 0.35 * i)  # tintinea en el vidrio
        sfx('216', F(t), -15, rate=0.7)
    sfx('3062', F(CAEN[2]) + 0.05, -13)                       # Fan
    sfx('2358', F(CAEN[2]) + 0.1, -16)
    sfx('1490', F(APP - 4), -14, pre=0.35)                    # entra el teléfono
    sfx('1490', F(PERFIL) - 0.05, -17, pre=0.35, rate=1.15)   # cambia a perfil
    sfx('3005', F(PERFIL + 6), -18)
    sfx('1490', F(FIN), -15, pre=0.4)                         # cierre
    sfx('2183', F(FIN + 10), -15)
    sfx('2357', F(FIN + 24), -19, pan=-0.3)
    sfx('2357', F(FIN + 29), -19, rate=1.1, pan=0.3)
    sfx('2908', F(GOLPE), -6, pre=0.05)

if VIDEO == 'chat':
    B = lambda k: round(11.84 * k)
    MSJ, APP, META, INVITA, FIN, GOLPE = [B(2), B(4), B(6), B(8), B(10)], B(13), B(19), B(25), B(31), B(37)
    musica('953', 0.44, F(GOLPE) - 0.01)
    sfx('2357', F(2), -18)                                    # titular
    for i, t in enumerate(MSJ):
        sfx('933', F(t), -12 - (i % 2), rate=1 + 0.04 * i, pan=0.35 if i == 4 else -0.25)  # llega el mensaje
    for fr in range(MSJ[4] - 9, MSJ[4], 3):
        sfx('1119', F(fr), -30, rate=1.4)                     # escribiendo...
    sfx('2358', F(MSJ[4]) + 0.08, -18)                        # Baifo festeja
    sfx('1490', F(APP - 4), -14, pre=0.35)                    # entra el teléfono
    sfx('1492', F(APP + 4), -18, pre=0.05)
    for t in [META, INVITA]:
        sfx('1490', F(t) - 0.05, -17, pre=0.35, rate=1.15)    # cambia la pantalla
        sfx('3005', F(t + 6), -18)
    sfx('1999', F(INVITA + 8), -14)                           # +5 Puntos
    sfx('1490', F(FIN), -15, pre=0.4)                         # cierre
    sfx('2183', F(FIN + 10), -15)
    sfx('2357', F(FIN + 24), -19, pan=-0.3)
    sfx('2357', F(FIN + 29), -19, rate=1.1, pan=0.3)
    sfx('2908', F(GOLPE), -6, pre=0.05)

if VIDEO == 'tarjeta':
    B = lambda k: round(18.11 * k)
    PERFORA, APP, SUMA, DIEZ, FIN, GOLPE = [B(k) for k in range(2, 9)], B(9), B(13), B(16), B(19), B(24)
    musica('6', 1.53, F(GOLPE) - 0.01)
    sfx('1492', F(2), -16, pre=0.3)                           # entra la tarjeta
    for i, t in enumerate(PERFORA):
        sfx('1111', F(t), -9 - (i % 2), rate=1 + 0.03 * i, pan=-0.4 + 0.12 * i)  # perfora
        sfx('216', F(t), -16, rate=0.6)
    sfx('1490', F(APP - 6), -14, pre=0.35)                    # sale el cartón
    sfx('2183', F(APP), -13)                                  # Ahora viven en Camina
    sfx('1492', F(APP + 3), -18, pre=0.05)
    sfx('3005', F(SUMA), -16)
    sfx('2357', F(DIEZ), -15)
    sfx('3062', F(DIEZ) + 0.05, -17)
    sfx('1490', F(FIN), -15, pre=0.4)                         # cierre
    sfx('2183', F(FIN + 10), -15)
    sfx('2357', F(FIN + 24), -19, pan=-0.3)
    sfx('2357', F(FIN + 29), -19, rate=1.1, pan=0.3)
    sfx('2908', F(GOLPE), -6, pre=0.05)

pk = np.abs(mix).max()
if pk > 0.98:
    mix *= 0.98 / pk
wf.write(OUT, SR, (mix * 32767).astype(np.int16))
print('ok', OUT, 'pico', round(pk, 3))
