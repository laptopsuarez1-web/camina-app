import type { ReactNode } from 'react';
import { AbsoluteFill, Audio, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Baifo, E_IN, E_IO, MENTA, TXT, Tiendas, cl, sp, tw } from './kit15';
import './marca';

// «Ruta del mes» (30 s): 3 lugares nuevos, a pie, cada mes. Pantallas reales de apps/mobile grabadas en la web con datos
// de ejemplo y locales reales (Ulu, Rouss Cafe, Hey Bubble!) en su ubicación real y con el camino a pie real (OSRM).
// Sin meses ni fechas (en la grabación «diciembre» se cambió por «del mes»). Muestra el premio y el local destacado (Rouss).
// Música: Mixkit 836 «Let's Move» desde 7,587 s (rompe con los locales, cuadro 253). Antes: Mixkit 33 «Motivating Mornings»
// a 120 BPM desde el pulso 8 (un pulso = 15 cuadros): la canción rompe cuando caen los locales y las trompetas entran con el cierre.

export const DUR_RUTA30 = 877;
const R = (k: string) => staticFile(`ruta/${k}`);
const n4 = (n: number, max: number) => String(Math.max(0, Math.min(max, Math.round(n)))).padStart(4, '0');

export const T = {
  evento: 75,
  detalle: 140,
  premio: 150,
  destacado: 200,
  toque: 245,
  caen: 253,
  camino: 397,
  visita: 472,
  confirmada: 562,
  completa: 622,
  album: 712,
  cierre: 772,
};

// ---------- fondo ----------
const Fondo = ({ f }: { f: number }) => {
  const a = Math.sin(f / 40) * 60;
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, #24164c 0%, #170f2a 50%, #0e0818 100%)' }}>
      <div style={{ position: 'absolute', left: -300 + a, top: 140, width: 900, height: 900, borderRadius: 999, background: 'radial-gradient(circle, rgba(124,82,230,0.28), transparent 65%)' }} />
      <div style={{ position: 'absolute', right: -320 - a, top: 1050, width: 1000, height: 1000, borderRadius: 999, background: 'radial-gradient(circle, rgba(98,240,182,0.10), transparent 65%)' }} />
    </AbsoluteFill>
  );
};

// ---------- textos ----------
const Titulo = ({ f, en, sale, a, b, top = 150, size = 92 }: { f: number; en: number; sale: number; a: ReactNode; b?: ReactNode; top?: number; size?: number }) => {
  if (f < en || f > sale + 9) return null;
  const e = sp(f - en, 14, 0.5);
  const e2 = sp(f - en - 5, 14, 0.5);
  const s = tw(f, sale, sale + 9, 0, 1, E_IN);
  const st = (k: number) => ({ opacity: Math.min(1, k * 1.6) * (1 - s), filter: `blur(${(1 - Math.min(1, k)) * 10 + s * 10}px)`, transform: `translateY(${(1 - k) * 36 - s * 24}px)` });
  return (
    <div style={{ position: 'absolute', left: 40, right: 40, top, textAlign: 'center', fontFamily: 'Mona', fontWeight: 800, fontSize: size, lineHeight: 1.05, letterSpacing: -2 }}>
      <div style={{ color: '#fff', ...st(e) }}>{a}</div>
      {b && <div style={{ color: MENTA, ...st(e2) }}>{b}</div>}
    </div>
  );
};

const Apoyo = ({ f, en, sale, children, top }: { f: number; en: number; sale: number; children: ReactNode; top: number }) => {
  if (f < en || f > sale + 6) return null;
  const e = tw(f, en, en + 10, 0, 1);
  const s = tw(f, sale, sale + 6, 0, 1, E_IN);
  return (
    <div style={{ position: 'absolute', left: 70, right: 70, top, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 700, fontSize: 40, lineHeight: 1.25, color: TXT, opacity: e * (1 - s), filter: `blur(${(1 - e) * 8 + s * 8}px)` }}>
      {children}
    </div>
  );
};

const Pastilla = ({ f, en, sale, children, top }: { f: number; en: number; sale: number; children: ReactNode; top: number }) => {
  if (f < en || f > sale + 6) return null;
  const e = sp(f - en, 12, 0.55);
  const s = tw(f, sale, sale + 6, 0, 1, E_IN);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', opacity: Math.min(1, e * 1.6) * (1 - s), transform: `translateY(${(1 - e) * 40}px) scale(${0.85 + 0.15 * e})` }}>
      <div style={{ padding: '16px 38px', borderRadius: 999, background: 'rgba(14,8,24,0.75)', boxShadow: 'inset 0 0 0 3px rgba(98,240,182,0.6), 0 0 40px rgba(98,240,182,0.25)', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 44, color: MENTA }}>{children}</div>
    </div>
  );
};

// Toque: anillo menta que se abre (coordenadas de la app, 430 × 932 puntos).
const Toque = ({ f, en, x, y, k }: { f: number; en: number; x: number; y: number; k: number }) => {
  const t = f - en;
  if (t < -4 || t > 16) return null;
  const p = tw(f, en - 4, en + 14, 0, 1);
  const dot = t < 0 ? tw(f, en - 4, en, 0, 1) : tw(f, en, en + 8, 1, 0);
  return (
    <>
      <div style={{ position: 'absolute', left: x * k - 34, top: y * k - 34, width: 68, height: 68, borderRadius: 99, background: `rgba(255,255,255,${0.55 * dot})`, transform: `scale(${0.7 + 0.3 * dot})` }} />
      {t >= 0 && <div style={{ position: 'absolute', left: x * k - 70, top: y * k - 70, width: 140, height: 140, borderRadius: 99, border: `5px solid rgba(98,240,182,${1 - p})`, transform: `scale(${0.3 + 0.9 * p})` }} />}
    </>
  );
};

// ---------- teléfono ----------
type Pantalla = { en: number; img: (f: number) => string; toques?: { en: number; x: number; y: number }[] };
const ANCHO = 700;
const BORDE = 22;
const SW = ANCHO - BORDE * 2;
const SH = (SW * 932) / 430;
const K = SW / 430;
const Telefono = ({ f, top, pantallas, style }: { f: number; top: number; pantallas: Pantalla[]; style?: React.CSSProperties }) => (
  <div style={{ position: 'absolute', left: 540 - ANCHO / 2, top, width: ANCHO, height: SH + BORDE * 2, borderRadius: 92, background: '#07050B', boxShadow: '0 70px 140px rgba(0,0,0,0.65), inset 0 0 0 3px #2E2838, 0 0 0 2px rgba(255,255,255,0.07), 0 0 120px rgba(98,240,182,0.10)', ...style }}>
    <div style={{ position: 'absolute', left: BORDE, top: BORDE, width: SW, height: SH, borderRadius: 72, overflow: 'hidden', background: '#16101F' }}>
      {pantallas.map((p, i) => {
        if (f < p.en - 1) return null;
        const sig = pantallas[i + 1];
        if (sig && f > sig.en + 13) return null;
        const q = i === 0 ? 1 : tw(f, p.en, p.en + 12, 0, 1, E_IO);
        const atras = sig ? tw(f, sig.en, sig.en + 12, 0, 1, E_IO) : 0;
        return (
          <div key={i} style={{ position: 'absolute', inset: 0, transform: `translateX(${(1 - q) * SW - atras * SW * 0.3}px)`, boxShadow: i ? '-24px 0 48px rgba(0,0,0,0.55)' : undefined, filter: atras ? `brightness(${1 - 0.4 * atras})` : undefined }}>
            <Img src={R(p.img(f))} style={{ position: 'absolute', left: 0, top: 0, width: SW, height: SH }} />
            {(p.toques ?? []).map((t, j) => (
              <Toque key={j} f={f} en={t.en} x={t.x} y={t.y} k={K} />
            ))}
          </div>
        );
      })}
    </div>
  </div>
);

// ---------- 0 · apertura: el mapa real de la ruta de fondo ----------
const MAPA = 'participar/0329.jpg';
const Apertura = ({ f }: { f: number }) => {
  if (f > T.evento + 14) return null;
  const z = interpolate(f, [0, T.evento + 14], [1.25, 1.42]);
  const s = tw(f, T.evento - 6, T.evento + 12, 0, 1, E_IN);
  const pill = sp(f - 4, 12, 0.55);
  return (
    <AbsoluteFill style={{ opacity: 1 - s }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
        <Img src={R(MAPA)} style={{ position: 'absolute', width: 1080, left: 0, top: -120, transform: `scale(${z})`, transformOrigin: '50% 30%', filter: 'brightness(0.55) saturate(1.1)' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(14,8,24,0.85) 0%, rgba(14,8,24,0.25) 35%, rgba(14,8,24,0.35) 65%, rgba(14,8,24,0.95) 100%)' }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 640, display: 'flex', justifyContent: 'center', opacity: Math.min(1, pill * 1.5), transform: `scale(${0.7 + 0.3 * pill})` }}>
        <div style={{ padding: '12px 30px', borderRadius: 999, background: MENTA, color: '#12281F', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 34, letterSpacing: 4 }}>RUTA DEL MES</div>
      </div>
      <Titulo f={f} en={10} sale={T.evento} a="3 lugares nuevos." b="A pie." top={760} size={104} />
      <Apoyo f={f} en={34} sale={T.evento} top={1020}>Cada mes, una excusa para salir a caminar</Apoyo>
    </AbsoluteFill>
  );
};

// ---------- 1 · la app: Eventos → Tu Ruta → caen los 3 locales ----------
const PANT: Pantalla[] = [
  { en: T.evento, img: () => 'evento/0039.jpg' },
  { en: T.detalle, img: (f) => `premio-ruta/${n4(10 + (f - T.premio) * 0.62, 42)}.jpg`, toques: [{ en: T.toque, x: 215, y: 897 }] },
  { en: T.caen, img: (f) => `participar/${n4(30 + (f - T.caen) * 2.05, 329)}.jpg` },
];
const Llegada = ({ f }: { f: number }) => {
  if (f < T.evento - 2 || f > T.camino + 16) return null;
  const e = sp(f - T.evento + 2, 13, 0.7);
  const s = tw(f, T.camino - 4, T.camino + 14, 0, 1, E_IN);
  return (
    <AbsoluteFill>
      <Telefono f={f} top={470 + (1 - e) * 1300} pantallas={PANT} style={{ transform: `rotate(${(1 - e) * 6}deg) scale(${1 + s * 0.6})`, transformOrigin: '50% 30%', opacity: 1 - s }} />
      <Titulo f={f} en={T.evento + 6} sale={T.premio - 6} a="Tu Ruta del mes" b="te espera." top={150} size={88} />
      <Titulo f={f} en={T.premio} sale={T.destacado - 6} a="Y hay premio:" b="lo regala Rouss Cafe." top={150} size={84} />
      <Titulo f={f} en={T.destacado} sale={T.caen - 6} a="Local destacado" b="del mes." top={150} size={88} />
      <Titulo f={f} en={T.caen} sale={T.camino - 8} a="Te tocan 3 locales" b="sorpresa." top={150} size={88} />
    </AbsoluteFill>
  );
};

// Rouss, local destacado: aro dorado sobre su pin del mapa (pin en 88,512 puntos de la app → 254,1476 px de la imagen).
const ORO = '#E2B33C';
const Destacado = ({ f, z }: { f: number; z: number }) => {
  const en = T.camino + 14;
  if (f < en) return null;
  const e = sp(f - en, 12, 0.55);
  const x = -100 + 372 + (254 - 372) * z;
  const y = -300 + 1209 + (1476 - 1209) * z;
  const pulso = ((f - en) % 30) / 30;
  return (
    <>
      <div style={{ position: 'absolute', left: x - 95, top: y - 95, width: 190, height: 190, borderRadius: 999, border: `6px solid ${ORO}`, opacity: e, transform: `scale(${0.6 + 0.4 * e})`, boxShadow: `0 0 50px ${ORO}` }} />
      <div style={{ position: 'absolute', left: x - 95, top: y - 95, width: 190, height: 190, borderRadius: 999, border: `4px solid ${ORO}`, opacity: e * (1 - pulso), transform: `scale(${1 + pulso * 0.6})` }} />
      <div style={{ position: 'absolute', left: x + 120, top: y - 52, opacity: Math.min(1, e * 1.5), transform: `translateX(${(1 - e) * -40}px)`, padding: '14px 28px', borderRadius: 999, background: ORO, color: '#1a1206', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 40, boxShadow: '0 20px 50px rgba(0,0,0,0.5)' }}>★ Local destacado</div>
    </>
  );
};

// ---------- 2 · el camino a pie, a pantalla completa ----------
const Camino = ({ f }: { f: number }) => {
  if (f < T.camino - 4 || f > T.visita + 14) return null;
  const e = tw(f, T.camino - 4, T.camino + 12, 0, 1, E_IO);
  const s = tw(f, T.visita - 6, T.visita + 12, 0, 1, E_IN);
  const z = interpolate(f, [T.camino, T.visita + 14], [1.0, 1.12], cl);
  return (
    <AbsoluteFill style={{ opacity: Math.min(e, 1 - s) }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
        <Img src={R(MAPA)} style={{ position: 'absolute', width: 1240, left: -100, top: -300, transform: `scale(${z})`, transformOrigin: '30% 45%' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(14,8,24,0.9) 0%, rgba(14,8,24,0) 26%, rgba(14,8,24,0) 62%, rgba(14,8,24,0.95) 88%)' }} />
      </div>
      <Titulo f={f} en={T.camino + 4} sale={T.visita - 6} a="Llega" b="caminando." top={110} size={110} />
      <Apoyo f={f} en={T.camino + 18} sale={T.visita - 6} top={1560}>Tu excusa para moverte. Y el camino también suma:</Apoyo>
      <Pastilla f={f} en={T.camino + 28} sale={T.visita - 6} top={1700}>1.000 pasos = 1 Punto</Pastilla>
      <Destacado f={f} z={z} />
    </AbsoluteFill>
  );
};

// ---------- 3 · la visita, completar la ruta y el álbum ----------
const PANT2: Pantalla[] = [
  { en: T.visita, img: (f) => `visita/${n4(14 + (f - T.visita) * 0.714, 67)}.jpg`, toques: [{ en: T.visita + 8, x: 86, y: 824 }, { en: T.visita + 70, x: 215, y: 832 }] },
  { en: T.confirmada, img: (f) => `visita/${n4(125 + (f - T.confirmada) * 1.2, 260)}.jpg` },
  { en: T.completa, img: (f) => `completa/${n4(20 + (f - T.completa) * 2, 239)}.jpg` },
  { en: T.album, img: (f) => `album/${n4((f - T.album) * 1.5, 89)}.jpg` },
];
const Visita = ({ f }: { f: number }) => {
  if (f < T.visita - 2 || f > T.cierre + 14) return null;
  const e = sp(f - T.visita + 2, 13, 0.7);
  const s = tw(f, T.cierre - 6, T.cierre + 12, 0, 1, E_IN);
  return (
    <AbsoluteFill style={{ opacity: 1 - s, filter: `blur(${s * 10}px)` }}>
      <Telefono f={f} top={470 + (1 - e) * 1300} pantallas={PANT2} style={{ transform: `scale(${1 - s * 0.06})` }} />
      <Titulo f={f} en={T.visita + 4} sale={T.confirmada - 6} a="Compra lo que quieras" b="y pide el código." top={150} size={82} />
      <Titulo f={f} en={T.confirmada} sale={T.completa - 6} a="Visita" b="confirmada." top={150} size={92} />
      <Titulo f={f} en={T.completa} sale={T.album - 6} a="Camina la Ruta" b="y entras al sorteo." top={150} size={84} />
      <Titulo f={f} en={T.album} sale={T.cierre - 6} a="Guarda cada lugar" b="en tu álbum." top={150} size={84} />
    </AbsoluteFill>
  );
};

// ---------- cierre ----------
const Cierre = ({ f }: { f: number }) => {
  if (f < T.cierre) return null;
  const logo = sp(f - T.cierre - 2, 11, 0.6);
  const g = Math.exp(-(f - T.cierre) / 8);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 540 - 130, top: 300, width: 260, height: 260, borderRadius: 999, overflow: 'hidden', transform: `scale(${logo * (1 + g * 0.08)})`, boxShadow: '0 0 0 2px rgba(255,255,255,0.1), 0 30px 70px rgba(0,0,0,0.5)' }}>
        <Img src={staticFile('t15/logo-solo-morado.png')} style={{ width: '100%', height: '100%' }} />
      </div>
      <Titulo f={f} en={T.cierre + 8} sale={9999} a="Sal a conocer" b="algo nuevo." top={620} size={104} />
      <Apoyo f={f} en={T.cierre + 22} sale={9999} top={880}>Tu Ruta del mes te espera en Camina</Apoyo>
      <Tiendas f={f} en={T.cierre + 32} top={990} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1140, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 34, letterSpacing: 3, color: 'rgba(240,235,250,0.55)', opacity: tw(f, T.cierre + 44, T.cierre + 56, 0, 1) }}>CADA PASO CUENTA</div>
      <Baifo pose="3d-festeja.png" cx={540} base={1700} alto={interpolate(sp(f - (T.cierre + 26), 10, 0.5), [0, 1], [0, 420], cl)} style={{ transform: `translateY(${-Math.abs(Math.sin(((f - T.cierre) / 15) * Math.PI)) * 40}px)` }} />
      {g > 0.01 && <div style={{ position: 'absolute', inset: 0, background: `rgba(98,240,182,${g * 0.15})` }} />}
    </AbsoluteFill>
  );
};

export const Ruta30 = ({ audio = true }: { audio?: boolean }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: '#0e0818', overflow: 'hidden' }}>
      <Fondo f={f} />
      <Llegada f={f} />
      <Camino f={f} />
      <Visita f={f} />
      <Apertura f={f} />
      <Cierre f={f} />
      {f < 6 && <AbsoluteFill style={{ background: `rgba(14,8,24,${1 - f / 6})` }} />}
      {f > DUR_RUTA30 - 14 && <AbsoluteFill style={{ background: `rgba(14,8,24,${interpolate(f, [DUR_RUTA30 - 14, DUR_RUTA30 - 1], [0, 1], cl)})` }} />}
      {audio && <Audio src={staticFile('ruta/mezcla.wav')} />}
    </AbsoluteFill>
  );
};
