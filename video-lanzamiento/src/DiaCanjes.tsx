import type { ReactNode } from 'react';
import { AbsoluteFill, Audio, Easing, Img, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { IconoApple, IconoPlay, Tienda } from './Lanzamiento';
import './marca';

// CAMINA · «Un día de canjes» (30 s, 9:16). Un día caminando en Tarija, de la mañana a la noche:
// cada canje real (Ulu, Káva, Hey Bubble!) cierra con el golpe del v6 y la lluvia de monedas;
// después una ráfaga de locales, silencio, GOLPE FINAL con lluvia de monedas en toda la pantalla,
// «Cada paso cuenta», «Camina y gana» y el logo morado redondo.
// Ritmo de la música: 90 BPM = un tiempo cada 20 cuadros. Golpes fuertes: 120, 240, 360, 590, 750.

export const DUR_DIA = 900;
const MENTA = '#62f0b6';
const PUNTOS = '#2CFFAE';
const cl = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const E_OUT = Easing.bezier(0.16, 1, 0.3, 1);
const E_IN = Easing.bezier(0.7, 0, 0.84, 0);
const E_IO = Easing.bezier(0.65, 0, 0.35, 1);
const tw = (f: number, a: number, b: number, from: number, to: number, easing = E_OUT) => interpolate(f, [a, b], [from, to], { ...cl, easing });
const miles = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const rnd = (i: number, s = 1) => {
  const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const MONEDA = staticFile('dia/moneda.png');
const L = (k: string) => staticFile(`dia/logo/${k}`);

// ---------- golpes ----------
const RAFAGA = [440, 456, 472, 488, 500, 512, 522, 532, 540, 548];
const GOLPES = [12, 40, 80, 120, 160, 200, 240, 280, 320, 360, 400, ...RAFAGA, 590, 690, 710, 750];
const FUERTES = [120, 240, 360, 590, 750];
const ULTIMO = (f: number) => GOLPES.filter((g) => g <= f).pop() ?? -99;

// ---------- los canjes del día (premios reales de la base) ----------
type Canje = { s: number; hora: string; local: string; logo: string; img?: string; video?: string; pos?: string; puntos: number; premio: string[]; tinte: string };
const CANJES: Canje[] = [
  { s: 80, hora: '09:30', local: 'Ulu', logo: 'ulu.jpg', img: 'dia/img/ulu.jpg', pos: '42% 62%', puntos: 16, premio: ['MACARONS', 'GRATIS.'], tinte: 'rgba(255,170,90,0.20)' },
  { s: 200, hora: '13:00', local: 'Káva Eco Coffee', logo: 'kava.jpg', video: 'dia/v/c41865.mp4', pos: '50% 50%', puntos: 58, premio: ['CAFÉ + BROWNIE', 'A BS 23.'], tinte: 'rgba(98,240,182,0.16)' },
  { s: 320, hora: '16:30', local: 'Hey Bubble!', logo: 'hey.png', img: 'dia/img/hey.jpg', pos: '50% 50%', puntos: 18, premio: ['2 LIMONADAS', 'A BS 35.'], tinte: 'rgba(255,80,150,0.18)' },
];
const PASEOS = [
  { s: 160, clip: 'dia/v/c98.mp4', h0: 9 * 60 + 30, h1: 13 * 60, p0: 2480, p1: 5160, txt: 'SIGUES CAMINANDO' },
  { s: 280, clip: 'dia/v/c32616.mp4', h0: 13 * 60, h1: 16 * 60 + 30, p0: 5160, p1: 7840, txt: 'CADA PASO SUMA PUNTOS' },
  { s: 400, clip: 'dia/v/c15997.mp4', h0: 16 * 60 + 30, h1: 20 * 60, p0: 7840, p1: 10460, txt: 'Y LA NOCHE SIGUE' },
];
const LOCALES = ['galera.png', 'fripaps.jpg', 'pitza.jpg', 'burger.jpg', 'viena.jpg', 'luz.jpg', 'viviana.jpg', 'mush.jpg', 'chacha.jpg', 'sabor.jpg'];

// ---------- texto con golpe (igual al v6) ----------
const Golpe = ({ t, fin, lineas, size = 150, y, menta = [] as number[] }: { t: number; fin: number; lineas: string[]; size?: number; y: number; menta?: number[] }) => {
  const f = useCurrentFrame();
  if (f < t || f >= fin) return null;
  const k = f - t;
  const s = interpolate(k, [0, 7], [1.22, 1], { ...cl, easing: E_OUT }) * interpolate(f, [t, fin], [1, 1.05]);
  const blur = interpolate(k, [0, 6], [14, 0], cl);
  const sp = interpolate(k, [0, 9], [16, 0], { ...cl, easing: E_OUT });
  const o = interpolate(k, [0, 2], [0, 1], cl) * interpolate(f, [fin - 4, fin], [1, 0], cl);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: y, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${s})`, filter: blur > 0.2 ? `blur(${blur}px)` : undefined, opacity: o }}>
      {lineas.map((l, i) => (
        <div key={i} style={{ fontFamily: 'Mona', fontWeight: 900, fontSize: size, lineHeight: 0.98, letterSpacing: '-0.03em', color: menta.includes(i) ? MENTA : '#fff', whiteSpace: 'nowrap', textShadow: sp > 0.3 ? `${sp}px 0 rgba(98,240,182,0.75), ${-sp}px 0 rgba(140,90,255,0.75)` : '0 6px 40px rgba(0,0,0,0.45)' }}>
          {l}
        </div>
      ))}
    </div>
  );
};

const Susurro = ({ t, fin, children, y }: { t: number; fin: number; children: ReactNode; y: number }) => {
  const f = useCurrentFrame();
  if (f < t - 1 || f > fin) return null;
  const o = tw(f, t, t + 10, 0, 1, E_IO) * (1 - tw(f, fin - 6, fin, 0, 1, E_IN));
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 36, letterSpacing: '0.36em', paddingLeft: '0.36em', color: 'rgba(255,255,255,0.92)', opacity: o, transform: `translateY(${tw(f, t, t + 16, 14, 0)}px)`, textShadow: '0 2px 20px rgba(0,0,0,0.6)' }}>
      {children}
    </div>
  );
};

// ---------- hora del día ----------
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
const Hora = ({ min, o = 1, noche = false }: { min: number; o?: number; noche?: boolean }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top: 120, display: 'flex', justifyContent: 'center', opacity: o }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 32px 14px 24px', borderRadius: 999, background: 'rgba(10,6,24,0.55)', border: '2px solid rgba(255,255,255,0.14)', backdropFilter: 'blur(8px)' }}>
      {noche ? (
        <svg width={34} height={34} viewBox="0 0 24 24"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" fill="#cfc4ff" /></svg>
      ) : (
        <svg width={34} height={34} viewBox="0 0 24 24">
          <circle cx={12} cy={12} r={5} fill="#ffd36b" />
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return <line key={i} x1={12 + Math.cos(a) * 8} y1={12 + Math.sin(a) * 8} x2={12 + Math.cos(a) * 10.5} y2={12 + Math.sin(a) * 10.5} stroke="#ffd36b" strokeWidth={2} strokeLinecap="round" />;
          })}
        </svg>
      )}
      <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 46, color: '#fff', fontVariantNumeric: 'tabular-nums', letterSpacing: '0.02em' }}>{hhmm(min)}</span>
    </div>
  </div>
);

// ---------- monedas ----------
const Moneda = ({ x, y, d, rot, flip, o = 1, blur = 0 }: { x: number; y: number; d: number; rot: number; flip: number; o?: number; blur?: number }) => (
  <Img src={MONEDA} style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, width: d, height: d, opacity: o, transform: `rotate(${rot}deg) scaleX(${0.25 + 0.75 * Math.abs(Math.cos(flip))})`, filter: `${blur > 0.3 ? `blur(${blur}px) ` : ''}drop-shadow(0 6px 10px rgba(0,0,0,0.35))` }} />
);

// estallido: salen disparadas en círculo y caen con gravedad (llueven)
const Estallido = ({ t, x, y, n = 28, v = 34, dmin = 54, dmax = 96, seed = 1, r0 = 0, dur = 70 }: { t: number; x: number; y: number; n?: number; v?: number; dmin?: number; dmax?: number; seed?: number; r0?: number; dur?: number }) => {
  const f = useCurrentFrame();
  const k = f - t;
  if (k < 0 || k > dur) return null;
  return (
    <>
      {Array.from({ length: n }).map((_, i) => {
        const a = (i / n) * Math.PI * 2 + rnd(i, seed) * 0.5;
        const vel = v * (0.55 + 0.7 * rnd(i, seed + 2));
        const drag = 0.085;
        const s = (1 - Math.exp(-drag * k)) / drag;
        const px = x + Math.cos(a) * (r0 + vel * s);
        const py = y + Math.sin(a) * (r0 + vel * s) - 10 * s * 0.3 + 0.75 * k * k;
        const d = dmin + (dmax - dmin) * rnd(i, seed + 3);
        const o = interpolate(k, [0, 2, dur - 14, dur], [0, 1, 1, 0], cl);
        return <Moneda key={i} x={px} y={py} d={d} rot={k * (6 + 10 * rnd(i, seed + 4)) * (i % 2 ? 1 : -1)} flip={k * (0.18 + 0.2 * rnd(i, seed + 5)) + i} o={o} />;
      })}
    </>
  );
};

// lluvia: monedas que caen desde arriba por toda la pantalla
const Lluvia = ({ t, fin, n = 40, seed = 9, vel = 1, capa = 'frente' as 'frente' | 'fondo', densa = 1 }: { t: number; fin: number; n?: number; seed?: number; vel?: number; capa?: 'frente' | 'fondo'; densa?: number }) => {
  const f = useCurrentFrame();
  if (f < t || f > fin + 90) return null;
  const k = f - t;
  return (
    <>
      {Array.from({ length: n }).map((_, i) => {
        const z = capa === 'fondo' ? 0.35 + 0.35 * rnd(i, seed) : 0.75 + 0.6 * rnd(i, seed);
        const d = 110 * z;
        const nace = Math.floor(rnd(i, seed + 1) * (fin - t) * densa);
        const kk = k - nace;
        if (kk < 0 || t + nace > fin) return null;
        const y = -120 + kk * (22 + 16 * rnd(i, seed + 2)) * z * vel + 0.08 * kk * kk;
        if (y > 2050) return null;
        const x = 60 + 960 * rnd(i, seed + 3) + Math.sin(kk * 0.08 + i) * 30;
        return <Moneda key={i} x={x} y={y} d={d} rot={kk * 5 * (i % 2 ? 1 : -1)} flip={kk * (0.12 + 0.12 * rnd(i, seed + 4)) + i} o={capa === 'fondo' ? 0.55 : 1} blur={capa === 'fondo' ? 3 : 0} />;
      })}
    </>
  );
};

// ondas que salen del centro con el golpe
const Ondas = ({ t, x, y, r, n = 3, sep = 5, crece = 1.2, grosor = 6, dur = 40 }: { t: number; x: number; y: number; r: number; n?: number; sep?: number; crece?: number; grosor?: number; dur?: number }) => {
  const f = useCurrentFrame();
  return (
    <>
      {Array.from({ length: n }).map((_, i) => {
        const k = f - t - i * sep;
        if (k < 0 || k > dur) return null;
        const q = tw(k, 0, dur, 0, 1, Easing.out(Easing.cubic));
        const rr = r * (1 + crece * q);
        return <div key={i} style={{ position: 'absolute', left: x - rr, top: y - rr, width: rr * 2, height: rr * 2, borderRadius: '50%', border: `${grosor * (1 - q) + 1}px solid ${MENTA}`, opacity: (1 - q) * 0.8 }} />;
      })}
    </>
  );
};

// ---------- el aro de la app ----------
const Aro = ({ d, prog, pasos, texto = 1, brillo = 1, gira = 0 }: { d: number; prog: number; pasos?: number; texto?: number; brillo?: number; gira?: number }) => {
  const r = 108;
  const c = 2 * Math.PI * r;
  const a = 2 * Math.PI * prog - Math.PI / 2 + (gira * Math.PI) / 180;
  return (
    <div style={{ position: 'relative', width: d, height: d }}>
      <div style={{ position: 'absolute', left: -d * 0.35, top: -d * 0.35, width: d * 1.7, height: d * 1.7, borderRadius: '50%', background: `radial-gradient(circle, rgba(98,240,182,${0.2 * brillo * prog}) 0%, rgba(98,240,182,${0.06 * brillo * prog}) 40%, rgba(98,240,182,0) 68%)` }} />
      <svg width={d} height={d} viewBox="0 0 250 250" style={{ position: 'absolute', transform: `rotate(${-90 + gira}deg)` }}>
        <circle cx={125} cy={125} r={r} stroke="rgba(255,255,255,0.1)" strokeWidth={22} fill="none" />
        <circle cx={125} cy={125} r={r} stroke={MENTA} strokeWidth={22} fill="none" strokeLinecap="round" strokeDasharray={`${c} ${c}`} strokeDashoffset={c - prog * c} opacity={prog > 0.003 ? 1 : 0} />
      </svg>
      {prog > 0.003 && prog < 0.999 && (
        <div style={{ position: 'absolute', left: d / 2 + Math.cos(a) * (d * r) / 250 - 10, top: d / 2 + Math.sin(a) * (d * r) / 250 - 10, width: 20, height: 20, borderRadius: 10, background: '#EFFFF9', boxShadow: `0 0 24px 6px ${PUNTOS}` }} />
      )}
      {pasos !== undefined && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: texto }}>
          <div style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: d * 0.2, color: '#fff', letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{miles(pasos)}</div>
          <div style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: d * 0.062, color: 'rgba(255,255,255,0.7)', marginTop: d * 0.02 }}>pasos hoy</div>
        </div>
      )}
    </div>
  );
};

const Check = ({ d }: { d: number }) => (
  <div style={{ width: d, height: d, borderRadius: d / 2, background: MENTA, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 0 ${d * 0.09}px #0d0720, 0 0 40px rgba(98,240,182,0.6)` }}>
    <svg width={d * 0.55} height={d * 0.55} viewBox="0 0 24 24">
      <path d="M4.5 12.5l5 5L19.5 7" stroke="#0d0720" strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
);

const Logo = ({ src, d, borde = true }: { src: string; d: number; borde?: boolean }) => (
  <div style={{ width: d, height: d, borderRadius: d / 2, overflow: 'hidden', background: '#fff', boxShadow: borde ? `0 0 0 ${Math.max(3, d * 0.035)}px rgba(255,255,255,0.9), 0 10px 30px rgba(0,0,0,0.45)` : undefined, flexShrink: 0 }}>
    <Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
  </div>
);

// ---------- un canje (80 cuadros; el golpe cae en s + 40) ----------
const C0 = { x: 540, y: 930, d: 600 };
const EscenaCanje = ({ c }: { c: Canje }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { s } = c;
  if (f < s || f >= s + 80) return null;
  const k = f - s;
  const G = 40;
  const entra = spring({ frame: k, fps, config: { damping: 15, mass: 0.8 } });
  const cab = spring({ frame: k - 3, fps, config: { damping: 14, mass: 0.7 } });
  // el aro se llena y se tensa antes del golpe; con el golpe se completa
  const prog = k < G ? tw(k, 4, G - 1, 0, 0.94, Easing.bezier(0.5, 0, 0.75, 0.6)) : 1;
  const apriete = interpolate(k, [G - 5, G - 1], [1, 0.95], cl);
  const slam = k >= G ? interpolate(k, [G, G + 4, G + 14], [1.16, 0.98, 1], { ...cl, easing: E_OUT }) : 1;
  const zoomLento = interpolate(k, [0, 80], [1.0, 1.08]);
  const sale = tw(k, 74, 80, 0, 1, E_IN);
  const d = C0.d * (0.7 + 0.3 * entra) * apriete * slam;
  const dA = d + 110;
  const checkS = spring({ frame: k - G - 1, fps, config: { damping: 9, mass: 0.6 } });
  const ptsO = tw(k, 8, 16, 0, 1) * (1 - tw(k, G - 2, G, 0, 1));
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + sale * 0.25})`, opacity: 1 - sale, filter: sale > 0.05 ? `blur(${sale * 14}px)` : undefined }}>
      {/* luz del momento del día */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 30%, ${c.tinte} 0%, rgba(0,0,0,0) 60%)` }} />
      {/* cabecera: logo y nombre del local */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 250, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 26, opacity: Math.min(1, cab * 1.4), transform: `translateY(${(1 - cab) * -40}px)` }}>
        <Logo src={L(c.logo)} d={118} />
        <div style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 58, color: '#fff', letterSpacing: '-0.01em' }}>{c.local}</div>
      </div>
      {/* aro alrededor del premio */}
      <div style={{ position: 'absolute', left: C0.x - dA / 2, top: C0.y - dA / 2 }}>
        <Aro d={dA} prog={prog} brillo={k >= G ? 1.6 : 0.9} gira={(1 - entra) * -80} />
      </div>
      {/* el premio (foto real o video) dentro del círculo */}
      <div style={{ position: 'absolute', left: C0.x - d / 2, top: C0.y - d / 2, width: d, height: d, borderRadius: '50%', overflow: 'hidden', background: '#140b2c', boxShadow: '0 30px 80px rgba(0,0,0,0.55)' }}>
        {c.img && <Img src={staticFile(c.img)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: c.pos, transform: `scale(${zoomLento * 1.04})` }} />}
        {c.video && (
          <Sequence from={s} layout="none">
            <OffthreadVideo src={staticFile(c.video)} muted playbackRate={0.9} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: c.pos, transform: `scale(${zoomLento * 1.02})`, filter: 'brightness(1.1) contrast(1.05)' }} />
          </Sequence>
        )}
        <div style={{ position: 'absolute', inset: 0, background: '#fff', opacity: k < G ? 0 : interpolate(k, [G, G + 6], [0.55, 0], cl) }} />
      </div>
      {/* check del canje */}
      {k >= G && (
        <div style={{ position: 'absolute', left: C0.x + d * 0.3 - 64, top: C0.y + d * 0.3 - 64, transform: `scale(${checkS})` }}>
          <Check d={128} />
        </div>
      )}
      {/* Puntos que se canjean */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1360, display: 'flex', justifyContent: 'center', opacity: ptsO }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 34px 16px 18px', borderRadius: 999, background: 'rgba(98,240,182,0.12)', border: '2px solid rgba(98,240,182,0.45)' }}>
          <Img src={MONEDA} style={{ width: 58, height: 58 }} />
          <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 50, color: MENTA }}>Canjeas {c.puntos} Puntos</span>
        </div>
      </div>
      <Ondas t={s + G} x={C0.x} y={C0.y} r={dA * 0.5} n={3} sep={4} crece={0.9} grosor={8} dur={34} />
      <Estallido t={s + G} x={C0.x} y={C0.y} r0={C0.d * 0.42} n={30} v={36} seed={s} dur={44} />
      <Golpe t={s + G} fin={s + 78} lineas={c.premio} size={c.premio[0].length > 12 ? 112 : 128} y={1330} menta={[1]} />
    </AbsoluteFill>
  );
};

// ---------- caminando entre canje y canje (40 cuadros) ----------
const Paseo = ({ p }: { p: (typeof PASEOS)[number] }) => {
  const f = useCurrentFrame();
  if (f < p.s || f >= p.s + 40) return null;
  const k = f - p.s;
  const pasos = tw(k, 0, 38, p.p0, p.p1, E_IO);
  const entra = tw(k, 0, 6, 0, 1);
  return (
    <AbsoluteFill>
      <Sequence from={p.s} layout="none">
        <AbsoluteFill style={{ transform: `scale(${interpolate(k, [0, 40], [1.14, 1.04])})`, filter: `blur(${(1 - entra) * 10}px)` }}>
          <OffthreadVideo src={staticFile(p.clip)} muted playbackRate={0.8} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.08) saturate(0.95) brightness(0.92)' }} />
        </AbsoluteFill>
      </Sequence>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(8,6,18,0.55) 0%, rgba(8,6,18,0) 30%, rgba(8,6,18,0.1) 55%, rgba(8,6,18,0.85) 100%)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1420, textAlign: 'center' }}>
        <div style={{ fontFamily: 'Mona', fontWeight: 900, fontSize: 190, color: '#fff', letterSpacing: '-0.03em', lineHeight: 1, fontVariantNumeric: 'tabular-nums', textShadow: '0 8px 50px rgba(0,0,0,0.5)' }}>{miles(pasos)}</div>
        <div style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 44, color: MENTA, marginTop: 6, letterSpacing: '0.04em' }}>pasos hoy</div>
      </div>
      <Susurro t={p.s + 4} fin={p.s + 40} y={1330}>
        {p.txt}
      </Susurro>
    </AbsoluteFill>
  );
};

// ---------- ráfaga de locales (440-560) ----------
const R0 = { x: 540, y: 960 };
const Rafaga = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < 440 || f >= 562) return null;
  const chupa = tw(f, 552, 561, 0, 1, E_IN);
  const pasos = tw(f, 440, 556, 10460, 12480, E_IO);
  const aroIn = spring({ frame: f - 440, fps, config: { damping: 14 } });
  return (
    <AbsoluteFill style={{ transform: `scale(${1 - chupa * 0.85}) rotate(${chupa * 40}deg)`, opacity: 1 - chupa }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(98,240,182,0.10) 0%, rgba(0,0,0,0) 55%)' }} />
      <div style={{ position: 'absolute', left: R0.x - 210, top: R0.y - 210, transform: `scale(${0.6 + 0.4 * aroIn}) rotate(${(f - 440) * 0.6}deg)` }}>
        <Aro d={420} prog={Math.min(1, pasos / 12480)} brillo={1.2} />
      </div>
      <div style={{ position: 'absolute', left: R0.x - 210, top: R0.y - 210, width: 420, height: 420 }}>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 84, color: '#fff', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{miles(pasos)}</div>
          <div style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: 28, color: 'rgba(255,255,255,0.7)', marginTop: 8 }}>pasos hoy</div>
        </div>
      </div>
      {LOCALES.map((k, i) => {
        const h = RAFAGA[i];
        if (f < h - 6) return null;
        const a = (i / LOCALES.length) * Math.PI * 2 - Math.PI / 2 + (f - 440) * 0.008;
        const r = 380;
        const q = tw(f, h - 6, h, 0, 1, E_IN);
        const x = R0.x + Math.cos(a) * r * q;
        const y = R0.y + Math.sin(a) * r * q;
        const sc = f < h ? 2.4 - 1.4 * q : interpolate(f - h, [0, 3, 10], [1.25, 0.95, 1], cl);
        const dd = 150;
        return (
          <div key={k} style={{ position: 'absolute', left: x - dd / 2, top: y - dd / 2, transform: `scale(${sc})`, opacity: f < h ? q : 1 }}>
            <Logo src={L(k)} d={dd} />
          </div>
        );
      })}
      {RAFAGA.map((h, i) => {
        const a = (i / LOCALES.length) * Math.PI * 2 - Math.PI / 2 + (h - 440) * 0.008;
        return <Estallido key={h} t={h} x={R0.x + Math.cos(a) * 380} y={R0.y + Math.sin(a) * 380} n={9} v={18} dmin={36} dmax={56} seed={h} r0={60} dur={30} />;
      })}
      <Golpe t={440} fin={528} lineas={['Y SIGUES', 'CANJEANDO.']} size={124} y={250} menta={[1]} />
      <Golpe t={532} fin={556} lineas={['TODO EL DÍA.']} size={124} y={1560} menta={[]} />
    </AbsoluteFill>
  );
};

// ---------- golpe final, «cada paso cuenta», «camina y gana» y logo ----------
const F0 = { x: 540, y: 860, d: 640 };
const LOGO = { x: 540, y: 640, d: 330 };
const Final = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < 560) return null;
  // silencio: solo late la punta del aro
  const latido = interpolate(f, [566, 572, 586], [0, 1, 0], cl);
  const slam = interpolate(f, [590, 596, 610], [1.7, 0.97, 1], { ...cl, easing: E_OUT });
  const m = tw(f, 690, 722, 0, 1, E_IO); // el aro sube y se vuelve el logo
  const dF = F0.d * slam * (1 - m) + LOGO.d * 1.08 * m;
  const yF = F0.y + (LOGO.y - F0.y) * m;
  const logoIn = spring({ frame: f - 750, fps, config: { damping: 12, mass: 0.8 } });
  const txt = (t: number) => tw(f, t, t + 14, 0, 1);
  return (
    <AbsoluteFill>
      {f < 590 && (
        <div style={{ position: 'absolute', left: R0.x - 14, top: R0.y - 14, width: 28, height: 28, borderRadius: 14, background: '#EFFFF9', boxShadow: `0 0 ${30 + 40 * latido}px ${PUNTOS}`, opacity: tw(f, 562, 568, 0, 1) * (0.55 + 0.45 * latido) }} />
      )}
      {f >= 590 && <Lluvia t={592} fin={740} n={34} seed={21} capa="fondo" />}
      <Ondas t={590} x={F0.x} y={F0.y} r={F0.d * 0.47} n={4} sep={4} crece={1.6} grosor={9} dur={46} />
      <Estallido t={590} x={F0.x} y={F0.y} r0={F0.d * 0.45} n={36} v={44} dmin={60} dmax={120} seed={590} dur={70} />
      {f >= 590 && <Lluvia t={594} fin={720} n={30} seed={33} capa="frente" />}
      {f >= 590 && f < 756 && (
        <div style={{ position: 'absolute', left: F0.x - dF / 2, top: yF - dF / 2, opacity: 1 - tw(f, 748, 756, 0, 1) }}>
          <Aro d={dF} prog={1} pasos={12480} texto={1 - tw(f, 690, 700, 0, 1)} brillo={1.5} gira={(1 - tw(f, 590, 624, 0, 1, E_OUT)) * -160} />
        </div>
      )}
      <Golpe t={596} fin={688} lineas={['CADA PASO', 'CUENTA.']} size={158} y={1290} menta={[1]} />
      <Golpe t={690} fin={748} lineas={['CAMINA']} size={190} y={1110} />
      <Golpe t={710} fin={748} lineas={['Y GANA.']} size={190} y={1300} menta={[0]} />
      {/* cierre: logo morado y redondo */}
      {f >= 748 && (
        <AbsoluteFill>
          <div style={{ position: 'absolute', left: LOGO.x - 700, top: LOGO.y - 700, width: 1400, height: 1400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(98,240,182,0.16) 0%, rgba(98,240,182,0.04) 40%, rgba(98,240,182,0) 65%)', opacity: logoIn }} />
          <div style={{ position: 'absolute', left: LOGO.x - LOGO.d / 2, top: LOGO.y - LOGO.d / 2, width: LOGO.d, height: LOGO.d, borderRadius: '50%', overflow: 'hidden', transform: `scale(${0.4 + 0.6 * logoIn})`, boxShadow: '0 0 0 4px rgba(98,240,182,0.35), 0 0 80px rgba(98,240,182,0.35)' }}>
            <Img src={staticFile('marca/logo-solo-morado.png')} style={{ width: '100%', height: '100%', transform: 'scale(1.02)' }} />
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 870, display: 'flex', justifyContent: 'center', opacity: txt(760), transform: `translateY(${tw(f, 760, 780, 30, 0)}px)` }}>
            <Img src={staticFile('marca/nombre-camina-transparente.png')} style={{ height: 150 }} />
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 1050, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 46, letterSpacing: '0.3em', paddingLeft: '0.3em', color: '#fff', opacity: txt(770) }}>CAMINA Y GANA</div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 1120, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 500, fontSize: 38, color: 'rgba(255,255,255,0.7)', opacity: txt(778) }}>Premios y descuentos en tus locales</div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 1330, display: 'flex', justifyContent: 'center', gap: 28 }}>
            <Tienda en={792} icono={<IconoApple />} nombre="App Store" />
            <Tienda en={798} icono={<IconoPlay />} nombre="Google Play" />
          </div>
        </AbsoluteFill>
      )}
      <Ondas t={750} x={LOGO.x} y={LOGO.y} r={LOGO.d * 0.5} n={3} sep={7} crece={1.6} grosor={6} dur={50} />
      <Estallido t={750} x={LOGO.x} y={LOGO.y} r0={LOGO.d * 0.5} n={22} v={30} dmin={44} dmax={80} seed={750} dur={60} />
      {f >= 760 && <Lluvia t={770} fin={900} n={14} seed={51} capa="fondo" vel={0.5} />}
    </AbsoluteFill>
  );
};

// ---------- inicio (0-80): «UN DÍA DE CANJES.» ----------
const Inicio = () => {
  const f = useCurrentFrame();
  if (f >= 82) return null;
  const pasos = tw(f, 4, 78, 0, 1250, E_IO);
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={40} layout="none">
        <AbsoluteFill style={{ transform: `scale(${interpolate(f, [0, 40], [1.18, 1.08])})` }}>
          <OffthreadVideo src={staticFile('dia/v/c4851.mp4')} muted playbackRate={0.85} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.06) saturate(1.05) brightness(0.95)' }} />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={40} durationInFrames={42} layout="none">
        <AbsoluteFill style={{ transform: `scale(${interpolate(f, [40, 82], [1.16, 1.06])})` }}>
          <OffthreadVideo src={staticFile('dia/v/c4893.mp4')} muted playbackRate={0.9} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.06) saturate(1.0) brightness(0.92)' }} />
        </AbsoluteFill>
      </Sequence>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(8,6,18,0.5) 0%, rgba(8,6,18,0.05) 30%, rgba(8,6,18,0.15) 55%, rgba(8,6,18,0.8) 100%)' }} />
      <Golpe t={12} fin={40} lineas={['UN DÍA']} size={220} y={760} />
      <Golpe t={40} fin={80} lineas={['DE', 'CANJES.']} size={200} y={680} menta={[1]} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1500, textAlign: 'center', opacity: tw(f, 6, 14, 0, 1) }}>
        <div style={{ fontFamily: 'Mona', fontWeight: 900, fontSize: 130, color: '#fff', letterSpacing: '-0.03em', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{miles(pasos)}</div>
        <div style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 40, color: MENTA, marginTop: 6, letterSpacing: '0.04em' }}>pasos hoy</div>
      </div>
    </AbsoluteFill>
  );
};

export const DiaDeCanjes = ({ musica = true }: { musica?: boolean }) => {
  const f = useCurrentFrame();
  // sacudida de cámara y destello en cada golpe
  const g = ULTIMO(f);
  const fuerte = FUERTES.includes(g) ? 1 : 0.4;
  const amp = interpolate(f - g, [0, 14], [18 * fuerte, 0], { ...cl, easing: Easing.out(Easing.quad) });
  const sx = Math.sin(f * 2.7) * amp;
  const sy = Math.cos(f * 3.3) * amp * 0.7;
  const flash = interpolate(f - g, [0, 5], [FUERTES.includes(g) ? 0.85 : RAFAGA.includes(g) ? 0.12 : 0.3, 0], cl);
  // hora del día (arriba)
  let min = 7 * 60;
  if (f >= 80) min = 9 * 60 + 30;
  for (const p of PASEOS) if (f >= p.s) min = f < p.s + 40 ? interpolate(f, [p.s + 2, p.s + 36], [p.h0, p.h1], { ...cl, easing: E_IO }) : p.h1;
  for (const c of CANJES) if (f >= c.s && f < c.s + 80) min = c.s === 80 ? 9 * 60 + 30 : min;
  const horaO = f < 4 ? tw(f, 0, 4, 0, 1) : f >= 556 ? 1 - tw(f, 552, 558, 0, 1) : 1;
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 55%, #1c0d40 0%, #0d0720 45%, #06040c 100%)', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px)` }}>
        <Inicio />
        {PASEOS.map((p) => (
          <Paseo key={p.s} p={p} />
        ))}
        {CANJES.map((c) => (
          <EscenaCanje key={c.s} c={c} />
        ))}
        <Rafaga />
        <Final />
        {f < 560 && <Hora min={min} o={horaO} noche={min >= 19 * 60} />}
      </AbsoluteFill>
      {/* viñeta, grano y destello */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.35) 100%)', pointerEvents: 'none' }} />
      <AbsoluteFill style={{ opacity: 0.04, mixBlendMode: 'overlay' }}>
        <svg width="1080" height="1920">
          <filter id="grano">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={f % 12} />
          </filter>
          <rect width="1080" height="1920" filter="url(#grano)" />
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: '#fff', opacity: flash, mixBlendMode: 'screen' }} />
      {musica && <Audio src={staticFile('dia/musica.wav')} />}
    </AbsoluteFill>
  );
};
