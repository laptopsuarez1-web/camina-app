import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, Audio, Img, interpolate, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Video } from '@remotion/media';
import { Baifo, E_IN, E_IO, MENTA, TXT, Tiendas, cl, sp, tw } from './kit15';
import './marca';

// «Así funciona Camina» (38,5 s). Base: el video v4 (36 s) que le gustó a Marcos, actualizado al 15 dic:
// Cada paso suma → tus pasos son Puntos → sal a caminar y conoce tu ciudad (mapa real con todos los locales) →
// tus locales → canje real en La Galera (2 salteñas gratis) → Ruta del mes, Actividad, grupos, ranking, insignias → cierre.
// Pantallas: app real (apps/mobile, main 15 dic) en la web con locales y premios reales de la base y personas de ejemplo.
// Música: Mixkit 836 «Let's Move» (120 BPM): cuadros 0-600 = canción 12,02-32,02 s (rompe en el cuadro 120);
// cuadros 600-1155 = canción 80,02-98,52 s (el golpe final de la canción cae en el cuadro 1080). Pulso = 15 cuadros.

export const DUR_ASI38 = 1155;
const A = (k: string) => staticFile(`asi/${k}`);
const n4 = (n: number, max: number) => String(Math.max(0, Math.min(max, Math.round(n)))).padStart(4, '0');

export const T = {
  drop: 120,
  mapa: 240,
  locales: 360,
  canje: 450,
  ruta: 600,
  actividad: 660,
  grupos: 720,
  tuGrupo: 780,
  ranking: 840,
  insignias: 900,
  cierre: 960,
  golpe: 1080,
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
  const e2 = sp(f - en - 4, 14, 0.5);
  const s = tw(f, sale, sale + 9, 0, 1, E_IN);
  const st = (k: number) => ({ opacity: Math.min(1, k * 1.6) * (1 - s), filter: `blur(${(1 - Math.min(1, k)) * 10 + s * 10}px)`, transform: `translateY(${(1 - k) * 36 - s * 24}px)` });
  return (
    <div style={{ position: 'absolute', left: 40, right: 40, top, textAlign: 'center', fontFamily: 'Mona', fontWeight: 800, fontSize: size, lineHeight: 1.05, letterSpacing: -2, textShadow: '0 6px 30px rgba(0,0,0,0.45)' }}>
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
    <div style={{ position: 'absolute', left: 70, right: 70, top, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 700, fontSize: 42, lineHeight: 1.25, color: TXT, opacity: e * (1 - s), filter: `blur(${(1 - e) * 8 + s * 8}px)`, textShadow: '0 4px 20px rgba(0,0,0,0.6)' }}>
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
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 36px 14px 20px', borderRadius: 999, background: 'rgba(14,8,24,0.8)', boxShadow: 'inset 0 0 0 3px rgba(98,240,182,0.6), 0 0 40px rgba(98,240,182,0.25)', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 44, color: MENTA }}>
        <Img src={staticFile('t15/moneda.png')} style={{ width: 56, height: 56 }} />
        {children}
      </div>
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
const TOP_TEL = 480;
const Telefono = ({ f, top, pantallas, style }: { f: number; top: number; pantallas: Pantalla[]; style?: CSSProperties }) => (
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
            <Img src={A(p.img(f))} style={{ position: 'absolute', left: 0, top: 0, width: SW, height: SH }} />
            {(p.toques ?? []).map((t, j) => (
              <Toque key={j} f={f} en={t.en} x={t.x} y={t.y} k={K} />
            ))}
          </div>
        );
      })}
    </div>
  </div>
);

// ---------- aro de la app (misma geometría que ProgressRing de Inicio: 250 pt, trazo 26, radio 108; aro fino 80/7) ----------
const PASOS = 8432;
const Aro = ({ pasos, escala }: { pasos: number; escala: number }) => {
  const size = 250;
  const r = 108;
  const c = 2 * Math.PI * r;
  const ir = 80;
  const ic = 2 * Math.PI * ir;
  const prog = Math.min(1, pasos / 8000);
  const ip = (pasos % 1000) / 1000;
  const ang = 2 * Math.PI * ip - Math.PI / 2;
  const tx = size / 2 + ir * Math.cos(ang);
  const ty = size / 2 + ir * Math.sin(ang);
  const puntos = Math.floor(pasos / 1000);
  const txt = Math.round(pasos).toLocaleString('es-BO').replace(/,/g, '.');
  return (
    <div style={{ position: 'absolute', left: -size / 2, top: -size / 2, width: size, height: size, transform: `scale(${escala})` }}>
      <svg width={size} height={size} style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)', overflow: 'visible' }}>
        <circle cx={125} cy={125} r={r} stroke="rgba(255,255,255,0.1)" strokeWidth={26} fill="none" />
        <circle cx={125} cy={125} r={r} stroke="#62F0B6" strokeWidth={26} fill="none" strokeLinecap="round" strokeDasharray={`${c} ${c}`} strokeDashoffset={c - prog * c} style={{ filter: 'drop-shadow(0 0 10px rgba(98,240,182,0.45))' }} />
        <circle cx={125} cy={125} r={ir} stroke="rgba(255,255,255,0.12)" strokeWidth={7} fill="none" />
        {ip > 0.005 && (
          <>
            {[19, 14, 10].map((w, i) => (
              <circle key={w} cx={125} cy={125} r={ir} stroke="#2CFFAE" strokeOpacity={[0.07, 0.11, 0.2][i]} strokeWidth={w} fill="none" strokeLinecap="round" strokeDasharray={`${ic} ${ic}`} strokeDashoffset={ic - ip * ic} />
            ))}
            <circle cx={125} cy={125} r={ir} stroke="#2CFFAE" strokeWidth={7} fill="none" strokeLinecap="round" strokeDasharray={`${ic} ${ic}`} strokeDashoffset={ic - ip * ic} />
          </>
        )}
      </svg>
      {ip > 0.005 && (
        <>
          <div style={{ position: 'absolute', left: tx - 13, top: ty - 13, width: 26, height: 26, borderRadius: 99, background: 'rgba(44,255,174,0.18)' }} />
          <div style={{ position: 'absolute', left: tx - 9, top: ty - 9, width: 18, height: 18, borderRadius: 99, background: 'rgba(44,255,174,0.35)' }} />
          <div style={{ position: 'absolute', left: tx - 5, top: ty - 5, width: 10, height: 10, borderRadius: 99, background: '#EFFFF9' }} />
        </>
      )}
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 40, color: '#fff', letterSpacing: -1.4, fontVariantNumeric: 'tabular-nums' }}>{txt}</div>
        <div style={{ fontFamily: 'Jakarta', fontWeight: 500, fontSize: 13, color: '#B9AEDC', marginTop: 2 }}>pasos hoy</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 8, padding: '4px 12px 4px 6px', borderRadius: 999, background: 'rgba(44,255,174,0.15)' }}>
          <Img src={staticFile('t15/moneda.png')} style={{ width: 14, height: 14 }} />
          <span style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: 12, color: '#2CFFAE' }}>+{puntos} {puntos === 1 ? 'Punto' : 'Puntos'}</span>
        </div>
      </div>
    </div>
  );
};

// ---------- 0 · apertura: piernas caminando y el aro que cuenta ----------
const pasosEn = (f: number) => interpolate(f, [4, 112], [0, PASOS], { ...cl, easing: (t) => 1 - Math.pow(1 - t, 1.6) });
const cruces = Array.from({ length: 8 }, (_, i) => {
  // cuadro en el que el aro pasa cada 1.000 pasos
  for (let f = 4; f < 120; f++) if (pasosEn(f) >= (i + 1) * 1000) return f;
  return 119;
});
export const CRUCES = cruces;
const Apertura = ({ f }: { f: number }) => {
  if (f > T.drop + 16) return null;
  const s = tw(f, T.drop - 4, T.drop + 14, 0, 1, E_IN);
  const z = interpolate(f, [0, T.drop + 16], [1.0, 1.1]);
  const e = sp(f - 4, 13, 0.6);
  // el aro viaja hasta el aro del teléfono
  const viaje = tw(f, T.drop - 12, T.drop + 6, 0, 1, E_IO);
  const cy = interpolate(viaje, [0, 1], [1130, TOP_TEL + BORDE + 243 * K]);
  const esc = interpolate(viaje, [0, 1], [2.3, K]) * e;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: 1 - s }}>
        <div style={{ position: 'absolute', left: 540 - 490, top: 1130 - 490, width: 980, height: 980, borderRadius: 999, overflow: 'hidden', transform: `scale(${0.85 + 0.15 * e})`, boxShadow: '0 0 0 6px rgba(98,240,182,0.35), 0 0 90px rgba(98,240,182,0.25), 0 40px 90px rgba(0,0,0,0.6)' }}>
          <div style={{ position: 'absolute', left: -50, top: -50, width: 1080, height: 1080, transform: `scale(${z})` }}>
            <Video src={A('piernas.mp4')} muted style={{ width: 1080, height: 1080 }} />
          </div>
          <div style={{ position: 'absolute', inset: 0, zIndex: 3, background: 'radial-gradient(circle, rgba(14,8,24,0) 55%, rgba(14,8,24,0.45) 100%)' }} />
        </div>
        <Titulo f={f} en={6} sale={T.drop - 8} a="Cada paso" b="suma." top={250} size={118} />
      </AbsoluteFill>
      <div style={{ position: 'absolute', left: 540, top: cy, opacity: 1 - tw(f, T.drop + 2, T.drop + 12, 0, 1) }}>
        <div style={{ position: 'absolute', left: -330, top: -330, width: 660, height: 660, borderRadius: 999, background: 'radial-gradient(circle, rgba(22,16,31,0.92) 0%, rgba(22,16,31,0.85) 55%, rgba(22,16,31,0) 72%)', opacity: e * (1 - viaje) }} />
        <Aro pasos={pasosEn(f)} escala={esc} />
        {cruces.map((c, i) => {
          const t = f - c;
          if (t < 0 || t > 22 || viaje > 0.3) return null;
          const p = tw(f, c, c + 22, 0, 1);
          return (
            <div key={i} style={{ position: 'absolute', left: 150 + (i % 2) * 40, top: -260 - p * 160, opacity: 1 - p, display: 'flex', alignItems: 'center', gap: 8, transform: `scale(${0.8 + sp(t, 10, 0.4) * 0.3})` }}>
              <Img src={staticFile('t15/moneda.png')} style={{ width: 64, height: 64 }} />
              <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 44, color: MENTA }}>+1</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------- 1 · tus pasos son Puntos (Inicio real) ----------
const PANT_INICIO: Pantalla[] = [{ en: T.drop, img: (f) => `inicio/${n4(40 + (f - T.drop) * 0.9, 149)}.jpg` }];
const Puntos = ({ f }: { f: number }) => {
  if (f < T.drop - 2 || f > T.mapa + 14) return null;
  const e = tw(f, T.drop - 2, T.drop + 10, 0, 1, E_IO);
  const s = tw(f, T.mapa - 6, T.mapa + 12, 0, 1, E_IN);
  return (
    <AbsoluteFill style={{ opacity: 1 - s }}>
      <Telefono f={f} top={TOP_TEL + (1 - e) * 120} pantallas={PANT_INICIO} style={{ opacity: e, transform: `scale(${1 + s * 0.5})`, transformOrigin: '50% 30%' }} />
      <Titulo f={f} en={T.drop + 2} sale={T.mapa - 6} a="Tus pasos" b="son Puntos." top={110} size={96} />
      <Pastilla f={f} en={T.drop + 30} sale={T.mapa - 6} top={1700}>
        1.000 pasos = 1 Punto
      </Pastilla>
    </AbsoluteFill>
  );
};

// ---------- 2 · sal a caminar y conoce tu ciudad (mapa real con todos los locales) ----------
const Mapa = ({ f }: { f: number }) => {
  if (f < T.mapa - 6 || f > T.locales + 14) return null;
  const e = tw(f, T.mapa - 6, T.mapa + 10, 0, 1, E_IO);
  const s = tw(f, T.locales - 6, T.locales + 12, 0, 1, E_IN);
  const cerca = tw(f, T.mapa + 58, T.mapa + 74, 0, 1, E_IO);
  const z1 = interpolate(f, [T.mapa - 6, T.mapa + 74], [1.18, 1.32], cl);
  const z2 = interpolate(f, [T.mapa + 58, T.locales + 14], [1.08, 1.2], cl);
  // la captura mide 1290 × 2796; se recorta la barra de búsqueda y la hoja de abajo
  const img = (src: string, z: number, o: number) => (
    <Img src={A(src)} style={{ position: 'absolute', width: 1080, left: 0, top: -170, opacity: o, transform: `scale(${z})`, transformOrigin: '50% 40%' }} />
  );
  return (
    <AbsoluteFill style={{ opacity: Math.min(e, 1 - s) }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#1c1030' }}>
        {img('lejos.png', z1, 1)}
        {img('cerca.png', z2, cerca)}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(14,8,24,0.95) 0%, rgba(14,8,24,0.55) 18%, rgba(14,8,24,0) 34%, rgba(14,8,24,0) 66%, rgba(14,8,24,0.92) 86%)' }} />
      </div>
      <Titulo f={f} en={T.mapa + 2} sale={T.locales - 6} a="Sal a caminar" b="y conoce tu ciudad." top={120} size={92} />
      <Apoyo f={f} en={T.mapa + 24} sale={T.locales - 6} top={1640}>
        Todos los locales de Camina, en el mapa
      </Apoyo>
    </AbsoluteFill>
  );
};

// ---------- 3 · tus locales (logos reales girando) ----------
const LOGOS = ['galera-logo.png', 'heybubble-logo.png', 'rouss-logo.jpg', 'ulu-logo.jpg', 'mush-logo.jpg', 'kava-logo.jpg', 'chacha-logo.jpg', 'sabor-logo.jpg', 'pitza-logo.jpg', 'burgershop-logo.jpg', 'fripaps-logo.jpeg', 'billarmania-logo.jpg', 'mimo-logo.jpg', 'luzdevida-logo.jpg', 'cancheritos-logo.png', 'bros-logo.jpg', 'sportline-logo.jpg', 'viena-logo.jpg', 'viviana-logo.jpg', 'bloom-logo.jpeg', 'elite-logo.jpg', 'armybox-logo.jpg', 'befit-logo.png'];
const Locales = ({ f }: { f: number }) => {
  if (f < T.locales - 6 || f > T.canje + 14) return null;
  const s = tw(f, T.canje - 6, T.canje + 12, 0, 1, E_IN);
  const giro = (f - T.locales) * 0.35;
  const centro = sp(f - T.locales, 12, 0.6);
  const anillos = [
    { r: 250, n: 9, tam: 150, dir: 1, desde: 0 },
    { r: 430, n: 14, tam: 140, dir: -1, desde: 9 },
  ];
  return (
    <AbsoluteFill style={{ opacity: 1 - s, transform: `scale(${1 + s * 0.15})` }}>
      <Titulo f={f} en={T.locales + 2} sale={T.canje - 6} a="Tus locales" b="favoritos." top={170} size={104} />
      <div style={{ position: 'absolute', left: 540, top: 1060 }}>
        <div style={{ position: 'absolute', left: -120, top: -120, width: 240, height: 240, borderRadius: 999, overflow: 'hidden', transform: `scale(${centro})`, boxShadow: '0 0 0 6px rgba(98,240,182,0.35), 0 0 80px rgba(98,240,182,0.35)' }}>
          <Img src={staticFile('t15/logo-solo-morado.png')} style={{ width: '100%', height: '100%' }} />
        </div>
        {anillos.map((a) =>
          Array.from({ length: a.n }, (_, i) => {
            const k = a.desde + i;
            const ang = ((i / a.n) * 360 + giro * a.dir + (a.dir < 0 ? 12 : 0)) * (Math.PI / 180);
            const e = sp(f - T.locales - 3 - k * 1.2, 11, 0.5);
            const x = Math.cos(ang) * a.r * e;
            const y = Math.sin(ang) * a.r * e;
            return (
              <div key={k} style={{ position: 'absolute', left: x - a.tam / 2, top: y - a.tam / 2, width: a.tam, height: a.tam, borderRadius: 999, overflow: 'hidden', background: '#fff', transform: `scale(${e})`, boxShadow: '0 0 0 4px rgba(255,255,255,0.9), 0 14px 30px rgba(0,0,0,0.5)' }}>
                <Img src={A(`logos/${LOGOS[k]}`)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            );
          }),
        )}
      </div>
      <Apoyo f={f} en={T.locales + 26} sale={T.canje - 6} top={1640}>
        Cafés, salteñas, jugos, deporte y mucho más
      </Apoyo>
    </AbsoluteFill>
  );
};

// ---------- 4 · el canje real en La Galera ----------
// Grabación canje/ (224 cuadros): toque «Canjear» en 24, «Canjear por» en 60, código 86-114, toque final en 114.
const canjeIdx = (f: number) => {
  const t = f - T.canje;
  const tramos: [number, number, number, number][] = [
    [0, 22, 0, 24],
    [22, 46, 24, 60],
    [46, 62, 60, 86],
    [62, 90, 86, 114],
    [90, 150, 114, 223],
  ];
  for (const [a, b, ra, rb] of tramos) if (t < b) return ra + ((t - a) / (b - a)) * (rb - ra);
  return 223;
};
const CONFIRMA = T.canje + 90;
const PANT_CANJE: Pantalla[] = [
  {
    en: T.canje,
    img: (f) => `canje/${n4(canjeIdx(f), 223)}.jpg`,
    toques: [
      { en: T.canje + 21, x: 215, y: 723 },
      { en: T.canje + 45, x: 215, y: 884 },
      { en: CONFIRMA - 1, x: 215, y: 832 },
    ],
  },
];
const Canje = ({ f }: { f: number }) => {
  if (f < T.canje - 2 || f > T.ruta + 4) return null;
  const e = sp(f - T.canje + 2, 13, 0.7);
  return (
    <AbsoluteFill>
      <Telefono f={f} top={TOP_TEL + (1 - e) * 1300} pantallas={PANT_CANJE} style={{ transform: `rotate(${(1 - e) * 6}deg)` }} />
      <Titulo f={f} en={T.canje + 4} sale={CONFIRMA - 6} a="Canjéalos" b="en tu local." top={150} size={96} />
      <Titulo f={f} en={CONFIRMA + 6} sale={9999} a="2 salteñas gratis" b="en La Galera." top={150} size={88} />
    </AbsoluteFill>
  );
};

// ---------- 5 · y mucho más: Ruta del mes, Actividad, grupos, ranking, insignias ----------
const PANT_MAS: Pantalla[] = [
  { en: T.ruta, img: (f) => `canje/${n4(223, 223)}.jpg` },
  { en: T.ruta + 1, img: (f) => `ruta/${n4((f - T.ruta) * 0.7, 39)}.jpg` },
  { en: T.actividad, img: (f) => `actividad/${n4((f - T.actividad) * 1.1, 74)}.jpg` },
  { en: T.grupos, img: (f) => `grupos/${n4((f - T.grupos) * 0.65, 39)}.jpg`, toques: [{ en: T.tuGrupo - 3, x: 160, y: 330 }] },
  { en: T.tuGrupo, img: (f) => `grupos/${n4(40 + (f - T.tuGrupo) * 1.2, 114)}.jpg` },
  { en: T.ranking, img: (f) => `ranking/${n4((f - T.ranking) * 1.1, 74)}.jpg` },
  { en: T.insignias, img: (f) => `insignias/${n4((f - T.insignias) * 0.9, 59)}.jpg` },
];
const Mas = ({ f }: { f: number }) => {
  if (f < T.ruta - 2 || f > T.cierre + 14) return null;
  const s = tw(f, T.cierre - 6, T.cierre + 12, 0, 1, E_IN);
  return (
    <AbsoluteFill style={{ opacity: 1 - s, filter: `blur(${s * 10}px)` }}>
      <Telefono f={f} top={TOP_TEL} pantallas={PANT_MAS} style={{ transform: `scale(${1 - s * 0.06})` }} />
      <Titulo f={f} en={T.ruta + 2} sale={T.actividad - 6} a="Tu Ruta del mes:" b="3 lugares nuevos." top={150} size={88} />
      <Titulo f={f} en={T.actividad} sale={T.grupos - 6} a="Tu semana," b="día a día." top={150} size={96} />
      <Titulo f={f} en={T.grupos} sale={T.tuGrupo - 6} a="Camina" b="con tu grupo." top={150} size={96} />
      <Titulo f={f} en={T.tuGrupo} sale={T.ranking - 6} a="Metas y retos" b="en equipo." top={150} size={96} />
      <Titulo f={f} en={T.ranking} sale={T.insignias - 6} a="Ranking" b="de toda la ciudad." top={150} size={92} />
      <Titulo f={f} en={T.insignias} sale={T.cierre - 6} a="Gana" b="insignias." top={150} size={96} />
    </AbsoluteFill>
  );
};

// ---------- cierre ----------
const Cierre = ({ f }: { f: number }) => {
  if (f < T.cierre) return null;
  const logo = sp(f - T.cierre - 4, 11, 0.6);
  const g = f >= T.golpe ? Math.exp(-(f - T.golpe) / 8) : 0;
  const late = f >= T.golpe ? 1 + 0.08 * Math.exp(-(f - T.golpe) / 6) : 1;
  const chip = sp(f - T.golpe, 9, 0.5);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 540 - 140, top: 250, width: 280, height: 280, borderRadius: 999, overflow: 'hidden', transform: `scale(${logo * late})`, boxShadow: '0 0 0 2px rgba(255,255,255,0.1), 0 30px 70px rgba(0,0,0,0.5)' }}>
        <Img src={staticFile('t15/logo-solo-morado.png')} style={{ width: '100%', height: '100%' }} />
      </div>
      <Titulo f={f} en={T.cierre + 12} sale={9999} a="Cada paso" b="suma." top={590} size={124} />
      <Apoyo f={f} en={T.cierre + 30} sale={9999} top={880}>
        Tus pasos son Puntos
      </Apoyo>
      {f >= T.golpe && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 975, display: 'flex', justifyContent: 'center', opacity: Math.min(1, chip * 1.6), transform: `scale(${0.6 + 0.4 * chip})` }}>
          <div style={{ padding: '16px 44px', borderRadius: 999, background: MENTA, color: '#12281F', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 46, letterSpacing: 3 }}>DESCÁRGALA GRATIS</div>
        </div>
      )}
      <Tiendas f={f} en={T.golpe + 6} top={1110} />
      <Baifo pose="3d-festeja.png" cx={540} base={1760} alto={interpolate(sp(f - (T.cierre + 40), 10, 0.5), [0, 1], [0, 400], cl)} style={{ transform: `translateY(${-Math.abs(Math.sin(((f - T.cierre) / 15) * Math.PI)) * 36}px)` }} />
      {g > 0.01 && <div style={{ position: 'absolute', inset: 0, background: `rgba(98,240,182,${g * 0.16})` }} />}
    </AbsoluteFill>
  );
};

export const Asi38 = ({ audio = true }: { audio?: boolean }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: '#0e0818', overflow: 'hidden' }}>
      <Fondo f={f} />
      <Sequence from={0} durationInFrames={T.drop + 20} layout="none">
        <Apertura f={f} />
      </Sequence>
      <Puntos f={f} />
      <Mapa f={f} />
      <Locales f={f} />
      <Canje f={f} />
      <Mas f={f} />
      <Cierre f={f} />
      {f < 5 && <AbsoluteFill style={{ background: `rgba(14,8,24,${1 - f / 5})` }} />}
      {f > DUR_ASI38 - 12 && <AbsoluteFill style={{ background: `rgba(14,8,24,${interpolate(f, [DUR_ASI38 - 12, DUR_ASI38 - 1], [0, 1], cl)})` }} />}
      {audio && <Audio src={staticFile('asi/mezcla.wav')} />}
    </AbsoluteFill>
  );
};
