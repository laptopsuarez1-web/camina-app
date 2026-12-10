import type { CSSProperties, ReactNode } from 'react';
import { Easing, Img, interpolate, spring, staticFile } from 'remotion';
import { IconoApple, IconoPlay } from './Lanzamiento';
import './marca';

// Piezas compartidas de los reels de 15 s (semáforo, calculadora, juego de mesa).
export const MENTA = '#62f0b6';
export const LILA = '#C9ADF5';
export const TXT = '#F0EBFA';
export const FONDO = '#16101F';
export const cl = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const E_OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const E_IN = Easing.bezier(0.7, 0, 0.84, 0);
export const E_IO = Easing.bezier(0.65, 0, 0.35, 1);
export const tw = (f: number, a: number, b: number, from: number, to: number, easing = E_OUT) => interpolate(f, [a, b], [from, to], { ...cl, easing });
export const S = (k: string) => staticFile(`t15/${k}`);
export const miles = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const sp = (f: number, d = 12, m = 0.6) => spring({ frame: f, fps: 30, config: { damping: d, mass: m } });

export const BAIFO: Record<string, number> = {
  '3d-camina.png': 577 / 853,
  '3d-festeja.png': 524 / 805,
  '3d-saluda.png': 588 / 844,
  '3d-confundido.png': 581 / 851,
  '3d-triste.png': 577 / 765,
};

export const Baifo = ({ pose, cx, base, alto, style }: { pose: string; cx: number; base: number; alto: number; style?: CSSProperties }) => {
  const ancho = alto * (BAIFO[pose] ?? 0.68);
  return (
    <div style={{ position: 'absolute', left: cx - ancho / 2, top: base - alto, width: ancho, height: alto, transformOrigin: '50% 100%', filter: 'drop-shadow(0 18px 24px rgba(0,0,0,0.5))', ...style }}>
      <Img src={S(pose)} style={{ width: '100%', height: '100%' }} />
    </div>
  );
};

export const Tienda = ({ en, icono, nombre, f }: { en: number; icono: ReactNode; nombre: string; f: number }) => {
  const s = sp(f - en, 14);
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '18px 34px 18px 28px',
        borderRadius: 26,
        background: 'rgba(255,255,255,0.06)',
        boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.3)',
        opacity: Math.min(1, s * 1.5),
        transform: `translateY(${(1 - s) * 40}px) scale(${0.85 + 0.15 * s})`,
      }}
    >
      {icono}
      <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 40, color: '#fff' }}>{nombre}</span>
    </div>
  );
};

export const Tiendas = ({ f, en, top }: { f: number; en: number; top: number }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', gap: 26 }}>
    <Tienda f={f} en={en} icono={<IconoApple />} nombre="App Store" />
    <Tienda f={f} en={en + 5} icono={<IconoPlay />} nombre="Google Play" />
  </div>
);

// Texto que entra con un pequeño salto y desenfoque (titulares cortos).
export const Titular = ({ f, en, sale = 9999, children, top, size = 76, color = '#fff', peso = 800 }: { f: number; en: number; sale?: number; children: ReactNode; top: number; size?: number; color?: string; peso?: number }) => {
  if (f < en || f >= sale + 8) return null;
  const e = sp(f - en, 14, 0.5);
  const s = tw(f, sale, sale + 8, 0, 1, E_IN);
  return (
    <div
      style={{
        position: 'absolute',
        left: 50,
        right: 50,
        top,
        textAlign: 'center',
        fontFamily: 'Mona',
        fontWeight: peso,
        fontSize: size,
        lineHeight: 1.08,
        letterSpacing: -1,
        color,
        opacity: Math.min(1, e * 1.6) * (1 - s),
        filter: `blur(${(1 - Math.min(1, e)) * 10 + s * 10}px)`,
        transform: `translateY(${(1 - e) * 36 - s * 30}px)`,
      }}
    >
      {children}
    </div>
  );
};

export const Chip = ({ children, bg, color = '#140d22', style }: { children: ReactNode; bg: string; color?: string; style?: CSSProperties }) => (
  <div style={{ padding: '10px 26px', borderRadius: 999, background: bg, color, fontFamily: 'Jakarta', fontWeight: 800, fontSize: 36, letterSpacing: 0.5, whiteSpace: 'nowrap', ...style }}>{children}</div>
);

// ---------- dígitos de 7 segmentos (semáforo y calculadora) ----------
//   a
// f   b
//   g
// e   c
//   d
const SEG: Record<string, string> = {
  '0': 'abcdef', '1': 'bc', '2': 'abdeg', '3': 'abcdg', '4': 'bcfg', '5': 'acdfg', '6': 'acdefg', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg',
  '-': 'g', ' ': '', 'P': 'abefg', 'E': 'adefg', 'r': 'eg', 'o': 'cdeg', 'A': 'abcefg', 'C': 'adef', 'L': 'def', 'H': 'bcefg', 'U': 'bcdef',
};
const POL: Record<string, string> = {
  a: '12,4 48,4 42,10 18,10',
  b: '50,6 50,46 44,42 44,12',
  c: '50,54 50,94 44,88 44,58',
  d: '12,96 48,96 42,90 18,90',
  e: '10,54 16,58 16,88 10,94',
  f: '10,6 16,12 16,42 10,46',
  g: '13,50 18,46 42,46 47,50 42,54 18,54',
};
export const Digito = ({ ch, alto, color, apagado = 'rgba(255,255,255,0.05)', punto = false }: { ch: string; alto: number; color: string; apagado?: string; punto?: boolean }) => {
  const on = SEG[ch] ?? '';
  const ancho = alto * 0.6;
  return (
    <svg width={ancho} height={alto} viewBox="0 0 60 100" style={{ overflow: 'visible', transform: 'skewX(-6deg)' }}>
      {Object.entries(POL).map(([k, p]) => (
        <polygon key={k} points={p} fill={on.includes(k) ? color : apagado} style={on.includes(k) ? { filter: `drop-shadow(0 0 6px ${color})` } : undefined} />
      ))}
      {punto && <circle cx={56} cy={94} r={4.5} fill={color} style={{ filter: `drop-shadow(0 0 6px ${color})` }} />}
    </svg>
  );
};

// Número con separador de miles «.» pintado como punto del segmento anterior.
export const Display = ({ texto, alto, color, celdas, apagado }: { texto: string; alto: number; color: string; celdas: number; apagado?: string }) => {
  const chars: { c: string; p: boolean }[] = [];
  for (const c of texto) {
    if (c === '.' && chars.length) chars[chars.length - 1].p = true;
    else chars.push({ c, p: false });
  }
  while (chars.length < celdas) chars.unshift({ c: ' ', p: false });
  return (
    <div style={{ display: 'flex', gap: alto * 0.14 }}>
      {chars.slice(-celdas).map((d, i) => (
        <Digito key={i} ch={d.c} alto={alto} color={color} punto={d.p} apagado={apagado} />
      ))}
    </div>
  );
};
