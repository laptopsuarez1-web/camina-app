import type { ReactNode } from 'react';
import { AbsoluteFill, Audio, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Baifo, Cierre, E_IN, E_IO, MENTA, TXT, Titular, cl, sp, tw } from './kit15';
import { IconoApple, IconoPlay } from './Lanzamiento';
import './marca';

// «Así empiezas en Camina» (30 s): descargar, crear la cuenta (pantallas reales del alta actual: entrar → Bienvenida →
// Tu perfil → Tu meta → Permisos) y cómo Camina lee los pasos (Salud en iPhone; Actividad física o Health Connect en
// Android; 1.000 pasos = 1 Punto, hasta 20 por día, solo los de hoy). Cortes al pulso de «Motivating Mornings» (Mixkit 33,
// llevada a 120 BPM como en el tráiler: un pulso = 15 cuadros; las trompetas entran con el cierre). Pantallas grabadas de apps/mobile en la web con datos de ejemplo (Valentina).

export const DUR_REGISTRO = 900;
const PULSO = 15;
export const B = (k: number) => Math.round(k * PULSO);
const R = (k: string) => staticFile(`registro/${k}`);
const n4 = (n: number) => String(Math.max(0, Math.round(n))).padStart(4, '0');

// Tiempos (cuadros)
export const T = {
  paso1: B(8), // 120
  paso2: B(16), // 240 (la canción arranca de verdad)
  bienvenida: B(20), // 300
  perfil: B(22), // 330
  meta: B(28), // 420
  permisos: B(31), // 465
  paso3: B(35), // 525
  aro: B(39), // 585
  cruces: [B(40), B(41), B(42), B(43), B(44)], // cada 1.000 pasos, un Punto, al pulso
  cierre: B(48), // 720 (entran las trompetas)
};

// ---------- fondo ----------
const Fondo = ({ f }: { f: number }) => {
  const a = Math.sin(f / 40) * 60;
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, #2c1a5c 0%, #1c1030 48%, #120a1e 100%)' }}>
      <div style={{ position: 'absolute', left: -300 + a, top: 120, width: 900, height: 900, borderRadius: 999, background: 'radial-gradient(circle, rgba(124,82,230,0.32), transparent 65%)' }} />
      <div style={{ position: 'absolute', right: -320 - a, top: 1000, width: 1000, height: 1000, borderRadius: 999, background: 'radial-gradient(circle, rgba(98,240,182,0.10), transparent 65%)' }} />
    </AbsoluteFill>
  );
};

// ---------- cabecera de los 3 pasos (como la barra «Paso X de 3» del alta) ----------
const PASOS = ['Descarga', 'Regístrate', 'Camina'];
const Cabecera = ({ f }: { f: number }) => {
  if (f < T.paso1 - 10 || f > T.cierre + 8) return null;
  const e = tw(f, T.paso1 - 10, T.paso1, 0, 1, E_IO);
  const s = tw(f, T.cierre - 6, T.cierre + 6, 0, 1, E_IN);
  const tramos = [T.paso1, T.paso2, T.paso3, T.cierre];
  const actual = f < T.paso2 ? 0 : f < T.paso3 ? 1 : 2;
  return (
    <div style={{ position: 'absolute', left: 70, right: 70, top: 92, opacity: 1 - s }}>
      <div style={{ display: 'flex', gap: 16 }}>
        {PASOS.map((_, i) => {
          const w = i < actual ? 1 : i === actual ? tw(f, tramos[i] + 4, tramos[i + 1] - 4, 0.12, 1, (t) => t) : 0;
          return (
            <div key={i} style={{ flex: 1, height: 12, borderRadius: 6, background: 'rgba(255,255,255,0.14)', overflow: 'hidden', transform: `scaleX(${e})`, transformOrigin: '0 50%' }}>
              <div style={{ width: `${w * 100}%`, height: '100%', borderRadius: 6, background: MENTA, boxShadow: '0 0 16px rgba(98,240,182,0.6)' }} />
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: 16, marginTop: 14 }}>
        {PASOS.map((p, i) => (
          <div key={p} style={{ flex: 1, fontFamily: 'Jakarta', fontWeight: 800, fontSize: 30, opacity: f < T.paso1 ? 0 : 1, color: i === actual ? MENTA : i < actual ? 'rgba(240,235,250,0.75)' : 'rgba(240,235,250,0.35)' }}>
            {p}
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------- título de cada paso ----------
const TituloPaso = ({ f, en, sale, n, titulo }: { f: number; en: number; sale: number; n: number; titulo: string }) => {
  if (f < en || f > sale + 8) return null;
  const e = sp(f - en, 13, 0.55);
  const s = tw(f, sale, sale + 8, 0, 1, E_IN);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 205, textAlign: 'center', opacity: Math.min(1, e * 1.5) * (1 - s), filter: `blur(${s * 10}px)` }}>
      <div style={{ display: 'inline-block', padding: '8px 26px', borderRadius: 999, background: MENTA, color: '#12281F', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 32, letterSpacing: 2, transform: `scale(${0.6 + 0.4 * e})` }}>PASO {n}</div>
      <div style={{ fontFamily: 'Mona', fontWeight: 800, fontSize: 92, letterSpacing: -2, color: '#fff', marginTop: 10, transform: `translateY(${(1 - e) * 40}px)` }}>{titulo}</div>
    </div>
  );
};

// Texto de apoyo debajo del título (cambia por pantalla, con desenfoque).
const Apoyo = ({ f, en, sale, children, top = 400, color = TXT }: { f: number; en: number; sale: number; children: ReactNode; top?: number; color?: string }) => {
  if (f < en || f > sale + 6) return null;
  const e = tw(f, en, en + 10, 0, 1);
  const s = tw(f, sale, sale + 6, 0, 1, E_IN);
  return (
    <div style={{ position: 'absolute', left: 60, right: 60, top, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 700, fontSize: 42, lineHeight: 1.25, color, opacity: e * (1 - s), filter: `blur(${(1 - e) * 8 + s * 8}px)`, transform: `translateY(${(1 - e) * 16}px)` }}>
      {children}
    </div>
  );
};

// Toque: anillo menta que se abre en el punto (coordenadas de la app, 430 × 932 puntos).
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

// ---------- teléfono con las pantallas grabadas ----------
type Pantalla = { en: number; img: (f: number) => string; toques?: { en: number; x: number; y: number }[] };
const ANCHO_TEL = 640;
const Telefono = ({ f, top, pantallas, style }: { f: number; top: number; pantallas: Pantalla[]; style?: React.CSSProperties }) => {
  const borde = 20;
  const sw = ANCHO_TEL - borde * 2;
  const sh = (sw * 1950) / 900;
  const k = sw / 430;
  return (
    <div style={{ position: 'absolute', left: 540 - ANCHO_TEL / 2, top, width: ANCHO_TEL, height: sh + borde * 2, borderRadius: 84, background: '#07050B', boxShadow: '0 70px 140px rgba(0,0,0,0.65), inset 0 0 0 3px #2E2838, 0 0 0 2px rgba(255,255,255,0.07)', ...style }}>
      <div style={{ position: 'absolute', left: borde, top: borde, width: sw, height: sh, borderRadius: 66, overflow: 'hidden', background: '#16101F' }}>
        {pantallas.map((p, i) => {
          if (f < p.en - 1) return null;
          const sig = pantallas[i + 1];
          if (sig && f > sig.en + 13) return null;
          const q = i === 0 ? 1 : tw(f, p.en, p.en + 12, 0, 1, E_IO);
          const atras = sig ? tw(f, sig.en, sig.en + 12, 0, 1, E_IO) : 0;
          return (
            <div key={i} style={{ position: 'absolute', inset: 0, transform: `translateX(${(1 - q) * sw - atras * sw * 0.3}px)`, boxShadow: i ? '-24px 0 48px rgba(0,0,0,0.55)' : undefined, filter: atras ? `brightness(${1 - 0.4 * atras})` : undefined }}>
              <Img src={R(p.img(f))} style={{ position: 'absolute', left: 0, top: 0, width: sw, height: sh }} />
              {(p.toques ?? []).map((t, j) => (
                <Toque key={j} f={f} en={t.en} x={t.x} y={t.y} k={k} />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ---------- 0 · apertura: logo, título y los 3 pasos, que suben a ser la barra de arriba ----------
const LISTA_Y = 1030;
const Apertura = ({ f }: { f: number }) => {
  if (f > T.paso1 + 2) return null;
  const sube = tw(f, T.paso1 - 13, T.paso1, 0, 1, E_IO);
  const logo = sp(f - 2, 14, 0.7);
  const aro = tw(f, 4, 26, 0, 1, E_IO);
  const arriba = tw(f, B(3), B(3) + 14, 0, 1, E_IO); // logo y título se acomodan arriba cuando aparece la lista
  const fuera = tw(f, T.paso1 - 22, T.paso1 - 12, 0, 1, E_IN);
  const anchoTramo = (1080 - 140 - 32) / 3;
  return (
    <AbsoluteFill>
      <div style={{ opacity: 1 - fuera, filter: `blur(${fuera * 10}px)`, position: 'absolute', inset: 0, transform: `translateY(${-arriba * 110}px)` }}>
        <div style={{ position: 'absolute', left: 540 - 110, top: 520, width: 220, height: 220, transform: `scale(${0.7 + 0.3 * logo})`, opacity: Math.min(1, logo * 1.5) }}>
          <Img src={staticFile('t15/logo-solo-morado.png')} style={{ width: '100%', height: '100%', borderRadius: 999 }} />
          <svg viewBox="0 0 220 220" style={{ position: 'absolute', inset: -14, width: 248, height: 248, overflow: 'visible' }}>
            <circle cx={110} cy={110} r={118} fill="none" stroke={MENTA} strokeWidth={4} strokeLinecap="round" pathLength={100} strokeDasharray={`${aro * 100} 100`} transform="rotate(-90 110 110)" opacity={0.85 * (1 - tw(f, 28, 44, 0, 1))} />
          </svg>
        </div>
        <Titular f={f} en={B(1) + 4} top={800} size={84}>
          Así empiezas en <span style={{ color: MENTA }}>Camina</span>
        </Titular>
      </div>
      {PASOS.map((p, i) => {
        const en = B(4 + i);
        if (f < en) return null;
        const e = sp(f - en, 13, 0.55);
        // de la lista al centro → a la etiqueta de la barra de arriba
        const x0 = 330;
        const y0 = LISTA_Y + i * 140;
        const x1 = 70 + i * (anchoTramo + 16);
        const y1 = 118;
        const x = x0 + (x1 - x0) * sube;
        const y = y0 + (y1 - y0) * sube;
        const k = 1 - sube * (1 - 30 / 64);
        return (
          <div key={p} style={{ position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'center', gap: 26 * k, transformOrigin: '0 0', opacity: Math.min(1, e * 1.6) * (1 - tw(f, T.paso1 - 2, T.paso1 + 2, 0, 1)), transform: `translateX(${(1 - e) * 60}px)` }}>
            <div style={{ width: 96 * k, height: 96 * k, borderRadius: 999, background: MENTA, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Mona', fontWeight: 900, fontSize: 54 * k, color: '#12281F', opacity: 1 - sube }}>{i + 1}</div>
            <div style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 64 * k, color: sube > 0.6 ? (i === 0 ? MENTA : 'rgba(240,235,250,0.4)') : '#fff', marginLeft: -122 * k * sube }}>{p}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------- 1 · descarga ----------
export const Lupa = () => (
  <svg viewBox="0 0 24 24" width={44} height={44} fill="none" stroke="rgba(240,235,250,0.7)" strokeWidth={2.4} strokeLinecap="round">
    <circle cx={10.5} cy={10.5} r={6.5} />
    <path d="M15.5 15.5 21 21" />
  </svg>
);
export const DESCARGA = { escribe: T.paso1 + 10, resultado: T.paso1 + 40, toque: T.paso1 + 56, listo: T.paso1 + 88 };
const Descarga = ({ f }: { f: number }) => {
  if (f < T.paso1 || f > T.paso2 + 10) return null;
  const s = tw(f, T.paso2 - 4, T.paso2 + 8, 0, 1, E_IN);
  const D = DESCARGA;
  const texto = 'Camina'.slice(0, Math.max(0, Math.floor((f - D.escribe) / 4) + 1));
  const caret = Math.floor(f / 8) % 2 === 0 && f < D.resultado + 10;
  const r = sp(f - D.resultado, 12, 0.55);
  const prog = tw(f, D.toque + 4, D.listo, 0, 1, (t) => t);
  const listo = f >= D.listo ? sp(f - D.listo, 10, 0.5) : 0;
  const barra = sp(f - T.paso1 - 4, 14, 0.6);
  return (
    <AbsoluteFill style={{ opacity: 1 - s, transform: `translateY(${-s * 120}px)`, filter: `blur(${s * 8}px)` }}>
      {/* buscador */}
      <div style={{ position: 'absolute', left: 110, right: 110, top: 560, height: 116, borderRadius: 999, background: 'rgba(255,255,255,0.08)', boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', gap: 22, padding: '0 40px', opacity: Math.min(1, barra * 1.5), transform: `scale(${0.85 + 0.15 * barra})` }}>
        <Lupa />
        <span style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: 50, color: '#fff' }}>{texto}</span>
        {caret && <span style={{ width: 4, height: 54, background: MENTA, marginLeft: -16 }} />}
      </div>
      {/* resultado: ícono real de la app */}
      {f >= D.resultado && (
        <div style={{ position: 'absolute', left: 110, right: 110, top: 740, height: 260, borderRadius: 48, background: 'rgba(42,26,85,0.85)', boxShadow: '0 40px 90px rgba(0,0,0,0.45), inset 0 0 0 2px rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: 34, padding: '0 40px', opacity: Math.min(1, r * 1.6), transform: `translateY(${(1 - r) * 60}px)` }}>
          <div style={{ position: 'relative', width: 180, height: 180 }}>
            <Img src={R('icon.png')} style={{ width: 180, height: 180, borderRadius: 42 }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'Mona', fontWeight: 800, fontSize: 62, color: '#fff', letterSpacing: -1 }}>Camina</div>
            <div style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: 32, color: 'rgba(240,235,250,0.65)', marginTop: 2 }}>Gratis</div>
          </div>
          {/* botón → anillo de descarga → listo */}
          <div style={{ position: 'relative', width: 200, height: 96, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {f < D.toque + 4 ? (
              <div style={{ width: 200, height: 84, borderRadius: 999, background: MENTA, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 32, color: '#12281F', transform: `scale(${f >= D.toque ? 0.92 : 1})` }}>Descargar</div>
            ) : (
              <svg width={96} height={96} viewBox="0 0 96 96">
                <circle cx={48} cy={48} r={40} stroke="rgba(255,255,255,0.18)" strokeWidth={8} fill="none" />
                <circle cx={48} cy={48} r={40} stroke={MENTA} strokeWidth={8} fill={listo ? MENTA : 'none'} fillOpacity={listo} strokeLinecap="round" pathLength={100} strokeDasharray={`${prog * 100} 100`} transform="rotate(-90 48 48)" />
                {listo > 0 && <path d="M30 49 l12 12 l24 -26" stroke="#12281F" strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" transform={`translate(48 48) scale(${listo}) translate(-48 -48)`} />}
              </svg>
            )}
          </div>
        </div>
      )}
      <Apoyo f={f} en={T.paso1 + 70} sale={T.paso2 - 6} top={1070} color="rgba(240,235,250,0.8)">
        Búscala como «Camina»
      </Apoyo>
      {/* tiendas */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1200, display: 'flex', justifyContent: 'center', gap: 26 }}>
        {[
          { n: 'App Store', i: <IconoApple />, en: T.paso1 + 24 },
          { n: 'Google Play', i: <IconoPlay />, en: T.paso1 + 30 },
        ].map((t) => {
          const e = sp(f - t.en, 13, 0.6);
          return (
            <div key={t.n} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '20px 36px 20px 30px', borderRadius: 28, background: 'rgba(255,255,255,0.06)', boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.3)', opacity: Math.min(1, e * 1.5), transform: `translateY(${(1 - e) * 50}px) scale(${0.85 + 0.15 * e})` }}>
              {t.i}
              <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 42, color: '#fff' }}>{t.n}</span>
            </div>
          );
        })}
      </div>
      {f > T.paso1 + 6 && <Baifo pose="3d-camina.png" cx={540} base={1820 + (1 - sp(f - T.paso1 - 6, 12, 0.6)) * 420} alto={360} style={{ transform: `translateY(${-Math.abs(Math.sin(((f - T.paso1) / PULSO) * Math.PI)) * 22}px)` }} />}
    </AbsoluteFill>
  );
};

// ---------- 2 · crear la cuenta (pantallas reales) ----------
const clampSrc = (v: number, max: number) => n4(Math.min(max, Math.max(0, v)));
export const REG = {
  // toques (cuadros del video) — coordenadas medidas en las capturas (puntos de 430 × 932)
  google: T.bienvenida - 14,
  continuar1: T.perfil - 7,
  tarija: T.perfil + 6 + 38,
  terminos: T.perfil + 6 + 50,
  continuar2: T.meta - 7,
  listoMeta: T.permisos - 9,
  pasos: T.permisos + 3 + 10,
  avisos: T.permisos + 3 + 40,
  tecleo: T.perfil + 6, // cada 2 cuadros, una letra (Valentina, 15, 04, 1998)
};
const PANTALLAS: Pantalla[] = [
  { en: T.paso2, img: () => 'welcome/0002.jpg', toques: [{ en: REG.google, x: 215, y: 401 }] },
  { en: T.bienvenida, img: (f) => `bienvenida/${clampSrc(f - T.bienvenida + 8, 74)}.jpg`, toques: [{ en: REG.continuar1, x: 215, y: 880 }] },
  {
    en: T.perfil,
    img: (f) => `perfil/${clampSrc(f - T.perfil, 75)}.jpg`,
    toques: [
      { en: REG.tarija, x: 59, y: 462 },
      { en: REG.terminos, x: 30, y: 828 },
      { en: REG.continuar2, x: 215, y: 880 },
    ],
  },
  { en: T.meta, img: () => 'meta/0005.jpg', toques: [{ en: REG.listoMeta, x: 215, y: 880 }] },
  {
    en: T.permisos,
    img: (f) => `permisos/${clampSrc(f - T.permisos - 3, 69)}.jpg`,
    toques: [
      { en: REG.pasos, x: 350, y: 521 },
      { en: REG.avisos, x: 350, y: 629 },
    ],
  },
];
const Registro = ({ f }: { f: number }) => {
  if (f < T.paso2 - 2 || f > T.paso3 + 14) return null;
  const e = sp(f - T.paso2 + 2, 13, 0.7);
  const s = tw(f, T.paso3 - 4, T.paso3 + 12, 0, 1, E_IN);
  return (
    <AbsoluteFill>
      <Telefono f={f} top={505 + (1 - e) * 1300 + s * 1400} pantallas={PANTALLAS} style={{ transform: `rotate(${(1 - e) * 6}deg)` }} />
      <Apoyo f={f} en={T.paso2 + 6} sale={T.bienvenida - 4}>Entra con Google, Apple o tu correo</Apoyo>
      <Apoyo f={f} en={T.bienvenida + 2} sale={T.perfil - 4}>Mira cómo funciona</Apoyo>
      <Apoyo f={f} en={T.perfil + 2} sale={T.meta - 4}>Tu nombre, tu ciudad y los Términos</Apoyo>
      <Apoyo f={f} en={T.meta + 2} sale={T.permisos - 4}>Elige tu meta de pasos</Apoyo>
      <Apoyo f={f} en={T.permisos + 2} sale={T.paso3 - 4}>
        Activa <span style={{ color: MENTA }}>«Tus pasos»</span>
      </Apoyo>
    </AbsoluteFill>
  );
};

// ---------- 3 · cómo contamos tus pasos ----------
export const IconoAndroid = () => (
  <svg viewBox="0 0 24 24" width={54} height={54} fill="#fff" aria-hidden="true">
    <path d="M17.6 9.48l1.84-3.18a.4.4 0 0 0-.69-.4l-1.87 3.23a11.5 11.5 0 0 0-9.76 0L5.25 5.9a.4.4 0 0 0-.69.4L6.4 9.48A10.8 10.8 0 0 0 1 18h22a10.8 10.8 0 0 0-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z" />
  </svg>
);
const Fuente = ({ f, en, top, icono, so, app }: { f: number; en: number; top: number; icono: ReactNode; so: string; app: ReactNode }) => {
  const e = sp(f - en, 13, 0.6);
  return (
    <div style={{ position: 'absolute', left: 70, right: 70, top, height: 170, borderRadius: 40, background: 'rgba(42,26,85,0.9)', boxShadow: '0 30px 70px rgba(0,0,0,0.4), inset 0 0 0 2px rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: 30, padding: '0 40px', opacity: Math.min(1, e * 1.6), transform: `translateX(${(1 - e) * (top % 2 ? 1 : -1) * 160}px)` }}>
      <div style={{ width: 96, height: 96, borderRadius: 28, background: 'rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{icono}</div>
      <div>
        <div style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: 32, color: 'rgba(240,235,250,0.65)' }}>{so}</div>
        <div style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 38, color: '#fff', marginTop: 2, whiteSpace: 'nowrap' }}>{app}</div>
      </div>
    </div>
  );
};

// Pasos según el cuadro del video: cada cruce de 1.000 cae en un pulso (la grabación sube 50 pasos por cuadro).
const pasosEn = (f: number) => {
  const xs = [T.aro, ...T.cruces];
  const ys = [0, 1000, 2000, 3000, 4000, 5000];
  return interpolate(f, xs, ys, cl);
};
const srcInicio = (f: number) => clampSrc(6 + pasosEn(f) / 50 + Math.max(0, f - T.cruces[4]) * 0.6, 129);

const Contamos = ({ f }: { f: number }) => {
  if (f < T.paso3 || f > T.cierre + 10) return null;
  const s = tw(f, T.cierre - 6, T.cierre + 8, 0, 1, E_IN);
  const fuentesSale = tw(f, T.aro - 8, T.aro + 4, 0, 1, E_IN);
  const card = sp(f - T.aro + 4, 13, 0.7);
  const cw = 900;
  const ch = (cw * 915) / 1290;
  const cTop = 560;
  return (
    <AbsoluteFill style={{ opacity: 1 - s, filter: `blur(${s * 10}px)`, transform: `scale(${1 - s * 0.05})` }}>
      <Apoyo f={f} en={T.paso3 + 4} sale={T.aro - 6}>Tu teléfono ya cuenta tus pasos</Apoyo>
      <Apoyo f={f} en={T.aro} sale={T.cierre - 6}>Camina los lee y los vuelve Puntos</Apoyo>
      {f < T.aro + 6 && (
        <AbsoluteFill style={{ opacity: 1 - fuentesSale, transform: `scale(${1 - fuentesSale * 0.1})` }}>
          <Fuente f={f} en={T.paso3 + 12} top={600} icono={<IconoApple />} so="En iPhone" app="Salud" />
          <Fuente f={f} en={T.paso3 + 22} top={801} icono={<IconoAndroid />} so="En Android" app="Actividad física o Health Connect" />
          {/* los pasos viajan hasta Camina */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const t = ((f - T.paso3 - 26 - i * 5) % 30) / 30;
            if (f < T.paso3 + 26 + i * 5) return null;
            return <div key={i} style={{ position: 'absolute', left: 540 - 9 + Math.sin(i * 2.1) * 40, top: 990 + t * 170, width: 18, height: 18, borderRadius: 99, background: MENTA, opacity: Math.sin(t * Math.PI), boxShadow: '0 0 14px rgba(98,240,182,0.8)' }} />;
          })}
          <div style={{ position: 'absolute', left: 540 - 120, top: 1180, width: 240, height: 240, borderRadius: 999, overflow: 'hidden', transform: `scale(${sp(f - T.paso3 - 30, 11, 0.6)})`, boxShadow: '0 0 0 3px rgba(98,240,182,0.35), 0 0 60px rgba(98,240,182,0.25)' }}>
            <Img src={staticFile('t15/logo-solo-morado.png')} style={{ width: '100%', height: '100%' }} />
          </div>
        </AbsoluteFill>
      )}
      {/* Inicio real: el aro de afuera es la meta del día, el de adentro se llena cada 1.000 pasos */}
      {f >= T.aro - 4 && (
        <div style={{ position: 'absolute', left: 540 - cw / 2, top: cTop, width: cw, height: ch, borderRadius: 54, overflow: 'hidden', boxShadow: '0 60px 120px rgba(0,0,0,0.6), inset 0 0 0 2px rgba(255,255,255,0.08)', opacity: Math.min(1, card * 1.5), transform: `scale(${0.6 + 0.4 * card}) translateY(${(1 - card) * 300}px)` }}>
          <Img src={R(`inicio/${srcInicio(f)}.jpg`)} style={{ width: cw, height: ch }} />
        </div>
      )}
      {/* monedas que vuelan del aro a la fila de Puntos */}
      {T.cruces.map((c, i) => {
        if (f < c) return null;
        const p = tw(f, c, c + 12, 0, 1, E_IO);
        const x0 = 540;
        const y0 = cTop + ch * 0.7;
        const x1 = 540 + (i - 2) * 130;
        const y1 = 1530;
        const x = x0 + (x1 - x0) * p;
        const y = y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * 160;
        const llega = f >= c + 12 ? sp(f - c - 12, 9, 0.5) : 0;
        return (
          <div key={i} style={{ position: 'absolute', left: x - 55, top: y - 55, width: 110, height: 110, transform: `scale(${0.25 + 0.75 * p + 0.25 * Math.sin(llega * Math.PI)})`, opacity: Math.min(1, p * 4), filter: 'drop-shadow(0 0 18px rgba(98,240,182,0.6))' }}>
            <Img src={staticFile('t15/moneda.png')} style={{ width: '100%', height: '100%' }} />
          </div>
        );
      })}
      {/* lugares vacíos de las monedas */}
      {f >= T.aro &&
        [0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{ position: 'absolute', left: 540 + (i - 2) * 130 - 50, top: 1480, width: 100, height: 100, borderRadius: 99, border: '4px dashed rgba(240,235,250,0.18)', opacity: tw(f, T.aro + 4, T.aro + 14, 0, 1) }} />
        ))}
      {/* fórmula y reglas reales */}
      {f >= T.aro + 6 && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1335, textAlign: 'center', fontFamily: 'Mona', fontWeight: 800, fontSize: 84, letterSpacing: -1.5, color: '#fff', opacity: tw(f, T.aro + 6, T.aro + 16, 0, 1), transform: `translateY(${tw(f, T.aro + 6, T.aro + 18, 30, 0)}px)` }}>
          1.000 pasos = <span style={{ color: MENTA }}>1 Punto</span>
        </div>
      )}
      {[
        { t: 'Hasta 20 Puntos por día', en: T.cruces[4] + 8 },
        { t: 'Cuentan los pasos de hoy', en: T.cruces[4] + 20 },
      ].map((c, i) => {
        if (f < c.en) return null;
        const e = sp(f - c.en, 12, 0.55);
        return (
          <div key={c.t} style={{ position: 'absolute', left: 0, right: 0, top: 1640 + i * 104, display: 'flex', justifyContent: 'center', opacity: Math.min(1, e * 1.6), transform: `translateY(${(1 - e) * 40}px) scale(${0.85 + 0.15 * e})` }}>
            <div style={{ padding: '14px 34px', borderRadius: 999, background: 'rgba(98,240,182,0.12)', boxShadow: 'inset 0 0 0 2px rgba(98,240,182,0.45)', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 40, color: MENTA }}>{c.t}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export const Registro30 = ({ audio = true }: { audio?: boolean }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: '#120a1e', overflow: 'hidden' }}>
      <Fondo f={f} />
      <Apertura f={f} />
      <Cabecera f={f} />
      <TituloPaso f={f} en={T.paso1} sale={T.paso2 - 6} n={1} titulo="Descarga Camina" />
      <TituloPaso f={f} en={T.paso2} sale={T.paso3 - 6} n={2} titulo="Crea tu cuenta" />
      <TituloPaso f={f} en={T.paso3} sale={T.cierre - 6} n={3} titulo="Camina" />
      <Descarga f={f} />
      <Registro f={f} />
      <Contamos f={f} />
      <Cierre f={f} fin={T.cierre - 6} golpe={T.cierre} bt={PULSO} />
      {f < 6 && <AbsoluteFill style={{ background: `rgba(18,10,30,${1 - f / 6})` }} />}
      {f > DUR_REGISTRO - 14 && <AbsoluteFill style={{ background: `rgba(18,10,30,${interpolate(f, [DUR_REGISTRO - 14, DUR_REGISTRO - 1], [0, 1], cl)})` }} />}
      {audio && <Audio src={staticFile('registro/mezcla.wav')} />}
    </AbsoluteFill>
  );
};

export const PortadaRegistro = () => <Registro30 audio={false} />;
