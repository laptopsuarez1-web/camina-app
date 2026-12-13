import type { ReactNode } from 'react';
import { AbsoluteFill, Audio, Easing, Img, interpolate, useCurrentFrame } from 'remotion';
import { Baifo, Chip, cl, E_IO, FONDO, LILA, MENTA, S, sp, Tiendas, Titular, tw } from './kit15';

// CAMINA · reel de 15 s «Instrucciones: camina» (juego de mesa).
// Gancho: la tarjeta de instrucciones del juego dice solo «1. Camina. 2. Gana.» y «Fin de las instrucciones».
// Golpe de la música: el tablero en perspectiva; Baifo es la ficha y salta casilla por casilla al ritmo:
// +1 Punto (1.000 pasos), racha de 7 días +5, amigo invitado +5, premios reales (Macarons de Ulu gratis,
// 2 limonadas de Hey Bubble! a Bs 35) y la META con el logo. Cierre: «Cada paso cuenta», «Camina y gana», tiendas.
// Música: Mixkit 1147 «Funkee Monkeee» desde 13,28 s: el bajo entra justo en el cuadro 90.

export const DUR_JUEGO = 450;
const BT = (60 / 117.45) * 30;
const B = (k: number) => Math.round(90 + BT * k);
export const META = B(16);
const TILT = 54;
const BASE = 3200; // y de la SALIDA dentro del tablero
const FOCO = 1180; // altura de pantalla donde queda la ficha

type Casilla = { x: number; y: number; lado: number; tipo: 'salida' | 'punto' | 'racha' | 'amigo' | 'premio' | 'meta'; foto?: string; titulo?: string };
const CASILLAS: Casilla[] = [
  { x: 0, y: 0, lado: 250, tipo: 'salida' },
  { x: 0, y: -330, lado: 230, tipo: 'punto' },
  { x: 290, y: -590, lado: 230, tipo: 'punto' },
  { x: 290, y: -900, lado: 240, tipo: 'racha' },
  { x: 0, y: -1150, lado: 240, tipo: 'amigo' },
  { x: -290, y: -1400, lado: 230, tipo: 'punto' },
  { x: -290, y: -1760, lado: 300, tipo: 'premio', foto: 'mac.jpg' },
  { x: 40, y: -2110, lado: 300, tipo: 'premio', foto: 'hey.jpg' },
  { x: 0, y: -2520, lado: 380, tipo: 'meta' },
];
const LLEGA = CASILLAS.map((_, i) => (i === 0 ? 90 : B(2 * i)));
export const SALTOS = LLEGA.slice(1);
const VUELO = 11;

// dónde está la ficha (y la cámara) en el cuadro f
const posicion = (f: number) => {
  for (let i = 1; i < CASILLAS.length; i++) {
    const t1 = LLEGA[i];
    const t0 = t1 - VUELO;
    if (f < t0) return { ...CASILLAS[i - 1], z: 0, i: i - 1, p: 0 };
    if (f < t1) {
      const p = (f - t0) / VUELO;
      const a = CASILLAS[i - 1];
      const b = CASILLAS[i];
      const e = Easing.bezier(0.45, 0, 0.55, 1)(p);
      return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, z: Math.sin(p * Math.PI) * 220, i: i - 1, p };
    }
  }
  const u = CASILLAS[CASILLAS.length - 1];
  return { ...u, z: 0, i: CASILLAS.length - 1, p: 0 };
};
const camara = (f: number) => {
  // la cámara sigue a la ficha con un poco de retraso, para que se sienta el salto
  const a = posicion(f - 3);
  const b = posicion(f);
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
};

const Icono = ({ children }: { children: ReactNode }) => <div style={{ fontFamily: 'Mona', fontWeight: 900, fontSize: 64, color: '#120c1f', lineHeight: 1 }}>{children}</div>;

const CasillaVista = ({ c, i, f }: { c: Casilla; i: number; f: number }) => {
  const pisada = f >= LLEGA[i] ? Math.exp(-(f - LLEGA[i]) / 6) : 0;
  const activa = f >= LLEGA[i];
  const base =
    c.tipo === 'salida' ? '#3A2C5A' : c.tipo === 'punto' ? '#2E2247' : c.tipo === 'racha' ? '#F2985C' : c.tipo === 'amigo' ? LILA : c.tipo === 'meta' ? '#200A52' : '#1A1427';
  const lado = c.lado;
  let contenido: ReactNode = null;
  if (c.tipo === 'salida') contenido = <span style={{ fontFamily: 'Mona', fontWeight: 900, fontSize: 52, color: '#fff', letterSpacing: 2 }}>SALIDA</span>;
  if (c.tipo === 'punto')
    contenido = (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <Img src={S('moneda.png')} style={{ width: 110, height: 110, opacity: activa ? 0.35 : 1 }} />
        <span style={{ fontFamily: 'Mona', fontWeight: 900, fontSize: 46, color: MENTA }}>+1</span>
      </div>
    );
  if (c.tipo === 'racha')
    contenido = (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Icono>7 DÍAS</Icono>
        <span style={{ fontFamily: 'Mona', fontWeight: 900, fontSize: 70, color: '#120c1f' }}>+5</span>
      </div>
    );
  if (c.tipo === 'amigo')
    contenido = (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Icono>AMIGO</Icono>
        <span style={{ fontFamily: 'Mona', fontWeight: 900, fontSize: 70, color: '#120c1f' }}>+5</span>
      </div>
    );
  if (c.tipo === 'premio') contenido = <Img src={S(c.foto!)} style={{ position: 'absolute', inset: 14, width: lado - 28, height: lado - 28, objectFit: 'cover', borderRadius: 30 }} />;
  if (c.tipo === 'meta') contenido = <Img src={S('logo-solo-morado.png')} style={{ position: 'absolute', inset: 22, width: lado - 44, height: lado - 44, borderRadius: 999 }} />;
  return (
    <div
      style={{
        position: 'absolute',
        left: 700 + c.x - lado / 2,
        top: BASE + c.y - lado / 2,
        width: lado,
        height: lado,
        borderRadius: 44,
        background: base,
        boxShadow: `0 18px 0 rgba(0,0,0,0.45), inset 0 0 0 3px rgba(255,255,255,${0.08 + pisada * 0.5})${pisada > 0 ? `, 0 0 ${80 * pisada}px rgba(98,240,182,${0.7 * pisada})` : ''}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transform: `translateY(${pisada * 10}px)`,
      }}
    >
      {contenido}
    </div>
  );
};

// recompensas que saltan de la casilla al caer
const Premio = ({ f, en, children }: { f: number; en: number; children: ReactNode }) => {
  const s = f - en;
  if (s < 0 || s > 40) return null;
  const e = sp(s, 10, 0.45);
  const op = tw(s, 28, 40, 1, 0);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 760 - s * 3, display: 'flex', justifyContent: 'center', opacity: op, transform: `scale(${e})` }}>
      {children}
    </div>
  );
};
const MonedaMas = ({ texto }: { texto: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
    <Img src={S('moneda.png')} style={{ width: 110, height: 110, filter: 'drop-shadow(0 0 20px rgba(98,240,182,0.6))' }} />
    <span style={{ fontFamily: 'Mona', fontWeight: 900, fontSize: 64, color: MENTA, textShadow: '0 4px 20px rgba(0,0,0,0.6)' }}>{texto}</span>
  </div>
);

const Instrucciones = ({ f }: { f: number }) => {
  const entra = sp(f, 13, 0.7);
  const sale = tw(f, 84, 96, 0, 1, Easing.bezier(0.6, 0, 0.9, 0.4));
  if (f > 96) return null;
  const linea = (en: number) => ({ opacity: tw(f, en, en + 6, 0, 1), transform: `translateY(${(1 - tw(f, en, en + 8, 0, 1)) * 20}px)` });
  return (
    <div
      style={{
        position: 'absolute',
        left: 140,
        top: 420,
        width: 800,
        height: 760,
        borderRadius: 40,
        background: 'linear-gradient(170deg,#2B2140 0%,#1E1630 100%)',
        boxShadow: '0 50px 100px rgba(0,0,0,0.6), inset 0 0 0 3px rgba(98,240,182,0.35)',
        padding: '70px 74px',
        transform: `translateY(${(1 - entra) * 600 - sale * 1300}px) rotate(${-3 + (1 - entra) * 8 - sale * 14}deg)`,
      }}
    >
      <div style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 34, letterSpacing: 10, color: MENTA }}>INSTRUCCIONES</div>
      <div style={{ height: 3, background: 'rgba(98,240,182,0.3)', margin: '28px 0 44px' }} />
      <div style={{ fontFamily: 'Mona', fontWeight: 800, fontSize: 104, lineHeight: 1.12, color: '#fff', ...linea(10) }}>1. Camina.</div>
      <div style={{ fontFamily: 'Mona', fontWeight: 800, fontSize: 104, lineHeight: 1.12, color: MENTA, ...linea(30) }}>2. Gana.</div>
      <div style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: 36, color: 'rgba(240,235,250,0.55)', marginTop: 60, ...linea(52) }}>Fin de las instrucciones.</div>
    </div>
  );
};

export const Juego15 = ({ audio = true }: { audio?: boolean }) => {
  const f = useCurrentFrame();
  const tablero = f >= 84;
  const inclina = interpolate(tw(f, 86, 104, 0, 1, E_IO), [0, 1], [10, TILT]);
  const tabOp = tw(f, 84, 92, 0, 1);
  const cam = camara(f);
  const pos = posicion(f);
  const fin = tw(f, META + 14, META + 30, 0, 1, E_IO);
  // la cámara se aleja al final para que entre el cierre
  const caida = fin * 520;
  const llegoMeta = f >= META ? Math.exp(-(f - META) / 9) : 0;
  const postura = f >= META ? '3d-festeja.png' : pos.p > 0 ? '3d-festeja.png' : '3d-camina.png';
  const sombra = 1 - pos.z / 300;
  return (
    <AbsoluteFill style={{ background: FONDO, overflow: 'hidden' }}>
      {audio && <Audio src={S('mezcla-juego.wav')} />}
      <AbsoluteFill style={{ background: `radial-gradient(80% 50% at 50% 55%, rgba(91,49,163,${0.3 + llegoMeta * 0.35}) 0%, rgba(32,10,82,0.2) 50%, rgba(22,16,31,0) 80%)` }} />
      {/* gancho: Baifo lee las instrucciones */}
      {f < 90 && <Baifo pose={f < 56 ? '3d-confundido.png' : '3d-festeja.png'} cx={820} base={1560} alto={360} style={{ transform: `translateY(${(1 - sp(f - 14, 12)) * 500 - (f >= 56 ? Math.abs(Math.sin(((f - 56) / BT) * Math.PI)) * 50 : 0)}px) scale(${1 - tw(f, 84, 90, 0, 1)})` }} />}
      <Instrucciones f={f} />
      {/* el tablero */}
      {tablero && (
        <div style={{ position: 'absolute', inset: 0, perspective: 1500, perspectiveOrigin: '50% 20%', opacity: tabOp * (1 - fin), WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, transparent 19%, black 36%, black 100%)', maskImage: 'linear-gradient(180deg, transparent 0%, transparent 19%, black 36%, black 100%)' }}>
          <div
            style={{
              position: 'absolute',
              left: 540 - 700,
              top: FOCO + caida,
              width: 1400,
              height: 3800,
              transformOrigin: '50% 0%',
              transformStyle: 'preserve-3d',
              transform: `rotateX(${inclina}deg) translate(${-cam.x}px, ${-(BASE + cam.y)}px)`,
            }}
          >
            {/* tablero con cuadrícula suave */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 80,
                background: 'linear-gradient(180deg,#21183A 0%,#1A1330 100%)',
                backgroundImage: 'linear-gradient(rgba(255,255,255,0.035) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.035) 2px, transparent 2px)',
                backgroundSize: '120px 120px',
                boxShadow: 'inset 0 0 0 4px rgba(255,255,255,0.05)',
              }}
            />
            {/* camino punteado */}
            <svg width={1400} height={3800} style={{ position: 'absolute', inset: 0 }}>
              <polyline points={CASILLAS.map((c) => `${700 + c.x},${BASE + c.y}`).join(' ')} fill="none" stroke={MENTA} strokeOpacity={0.45} strokeWidth={14} strokeDasharray="4 34" strokeLinecap="round" />
            </svg>
            {CASILLAS.map((c, i) => (
              <CasillaVista key={i} c={c} i={i} f={f} />
            ))}
            {/* sombra de la ficha */}
            <div style={{ position: 'absolute', left: 700 + pos.x - 90 * sombra, top: BASE + pos.y - 30 * sombra, width: 180 * sombra, height: 60 * sombra, borderRadius: 999, background: 'rgba(0,0,0,0.45)', filter: 'blur(8px)' }} />
            {/* Baifo es la ficha: parado sobre el tablero */}
            <div
              style={{
                position: 'absolute',
                left: 700 + pos.x - 120,
                top: BASE + pos.y - 320,
                width: 240,
                height: 320,
                transformOrigin: '50% 100%',
                transform: `translateZ(${pos.z + 6}px) rotateX(${-inclina}deg) scale(${1 + llegoMeta * 0.12})`,
              }}
            >
              <Img src={S(postura)} style={{ position: 'absolute', bottom: 0, left: '50%', height: 320, transform: 'translateX(-50%)', filter: 'drop-shadow(0 10px 14px rgba(0,0,0,0.5))' }} />
            </div>
          </div>
        </div>
      )}
      {/* textos de cada casilla */}
      <Titular f={f} en={92} sale={LLEGA[1] - 6} top={230} size={80}>
        Tú eres la <span style={{ color: MENTA }}>ficha.</span>
      </Titular>
      <Titular f={f} en={LLEGA[1]} sale={LLEGA[3] - 6} top={240} size={68}>
        1.000 pasos = <span style={{ color: MENTA }}>1 Punto</span>
      </Titular>
      <Titular f={f} en={LLEGA[3]} sale={LLEGA[4] - 5} top={210} size={64}>
        7 días seguidos
        <br />
        <span style={{ color: MENTA }}>+5 Puntos</span>
      </Titular>
      <Titular f={f} en={LLEGA[4]} sale={LLEGA[5] - 5} top={210} size={64}>
        Invitas a un amigo
        <br />
        <span style={{ color: MENTA }}>+5 Puntos</span>
      </Titular>
      <Titular f={f} en={LLEGA[5]} sale={LLEGA[6] - 5} top={240} size={68}>
        Sigue sumando
      </Titular>
      <Titular f={f} en={LLEGA[6]} sale={LLEGA[7] - 5} top={240} size={68}>
        Premios <span style={{ color: MENTA }}>gratis</span>
      </Titular>
      <Titular f={f} en={LLEGA[7]} sale={META - 5} top={240} size={68}>
        y <span style={{ color: MENTA }}>descuentos</span>
      </Titular>
      {/* lo que se gana en cada casilla */}
      {[1, 2, 5].map((i) => (
        <Premio key={i} f={f} en={LLEGA[i]}>
          <MonedaMas texto="+1" />
        </Premio>
      ))}
      <Premio f={f} en={LLEGA[3]}>
        <MonedaMas texto="+5" />
      </Premio>
      <Premio f={f} en={LLEGA[4]}>
        <MonedaMas texto="+5" />
      </Premio>
      <Premio f={f} en={LLEGA[6]}>
        <div style={{ display: 'flex', gap: 12 }}>
          <Chip bg={MENTA}>GRATIS</Chip>
          <Chip bg="rgba(10,6,18,0.85)" color="#fff" style={{ boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.2)' }}>
            Macarons · Ulu
          </Chip>
        </div>
      </Premio>
      <Premio f={f} en={LLEGA[7]}>
        <div style={{ display: 'flex', gap: 12 }}>
          <Chip bg={LILA}>A Bs 35</Chip>
          <Chip bg="rgba(10,6,18,0.85)" color="#fff" style={{ boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.2)' }}>
            2 limonadas · Hey Bubble!
          </Chip>
        </div>
      </Premio>
      {/* cierre */}
      {f >= META + 14 && (
        <>
          <div style={{ position: 'absolute', left: 540 - 140, top: 330, width: 280, height: 280, borderRadius: 999, overflow: 'hidden', transform: `scale(${sp(f - (META + 14), 11, 0.6)})`, boxShadow: '0 0 0 2px rgba(255,255,255,0.1), 0 30px 70px rgba(0,0,0,0.5)' }}>
            <Img src={S('logo-solo-morado.png')} style={{ width: '100%', height: '100%' }} />
          </div>
          <Titular f={f} en={META + 20} top={670} size={88}>
            Cada paso cuenta
          </Titular>
          <Titular f={f} en={META + 26} top={775} size={88} color={MENTA}>
            Camina y gana
          </Titular>
          <Tiendas f={f} en={META + 34} top={940} />
          <Baifo pose="3d-festeja.png" cx={540} base={1520} alto={interpolate(sp(f - (META + 30), 10, 0.5), [0, 1], [0, 400], cl)} style={{ transform: `translateY(${-Math.abs(Math.sin(((f - META) / BT) * Math.PI)) * 40}px)` }} />
        </>
      )}
      {/* confeti de monedas al llegar a la META */}
      {f >= META && f < META + 40 &&
        Array.from({ length: 18 }).map((_, i) => {
          const s = f - META;
          const ang = (i / 18) * Math.PI * 2;
          const v = 22 + (i % 4) * 6;
          const x = 540 + Math.cos(ang) * v * s;
          const y = FOCO - 150 + Math.sin(ang) * v * s * 0.7 + s * s * 0.5;
          const t = i % 3 === 0 ? 60 : 30;
          return i % 3 === 0 ? (
            <Img key={i} src={S('moneda.png')} style={{ position: 'absolute', left: x - t / 2, top: y - t / 2, width: t, height: t, opacity: tw(s, 24, 40, 1, 0) }} />
          ) : (
            <div key={i} style={{ position: 'absolute', left: x - 7, top: y - 7, width: 14, height: 14, borderRadius: 4, background: i % 2 ? MENTA : LILA, opacity: tw(s, 24, 40, 1, 0), transform: `rotate(${s * 20 + i * 40}deg)` }} />
          );
        })}
    </AbsoluteFill>
  );
};
