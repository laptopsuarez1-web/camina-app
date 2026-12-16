import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, Audio, Easing, Img, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Baifo, Tiendas, TXT, sp } from './kit15';
import './marca';

// CAMINA · «Así funciona» = el video v4 (36 s) que le gustó a Marcos, igual en estructura, movimiento y efectos,
// solo actualizado al 15 dic: pantallas de la app de hoy, canje en La Galera (2 salteñas gratis), locales actuales,
// premios Rouss Cafe (café), La Galera (salteñas) y Fisioterapia Luz de Vida, y el cierre «Descárgala gratis».
// 120 BPM (15 cuadros por tiempo). Golpes: 90 meta, 390 locales, 660 comunidad, 960 cierre, 1080 golpe final.
// Pantallas: grabaciones cuadro a cuadro (430 × 932 pt, @3x) en public/asi/<nombre>/0000.jpg…

export const DUR_V4A = 1155;
const A = (k: string) => staticFile(`asi/${k}`);
const n4 = (n: number) => String(Math.max(0, Math.round(n))).padStart(4, '0');
const MAX: Record<string, number> = { inicio: 149, canje: 223, lista: 101, ruta: 99, grupos: 114, ranking: 74, insignias: 59, racha: 79, chat: 69, eventos: 49 };
const cuadro = (n: string, i: number) => A(`${n}/${n4(Math.min(MAX[n], Math.max(0, i)))}.jpg`);

// ---------- marca (igual que v4) ----------
const NEGRO = '#0b0b0d';
const MENTA = '#62f0b6';
const MORADO = '#200a52';
const TARJETA = '#1c1430';
const PUNTOS = '#2CFFAE';
const ETIQUETA = 36;
const X = 96;
const E_OUT = Easing.bezier(0.16, 1, 0.3, 1);
const E_IN = Easing.bezier(0.7, 0, 0.84, 0);
const E_IO = Easing.bezier(0.65, 0, 0.35, 1);
const cl = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const tw = (f: number, a: number, b: number, from: number, to: number, easing = E_OUT) => interpolate(f, [a, b], [from, to], { ...cl, easing });
const miles = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const MONEDA = staticFile('t15/moneda.png');
const logo = (k: string) => A(`logos/${k}`);

const Linea = ({ children, entra, sale, size = 116, color = '#fff', weight = 800, family = 'Mona', style }: { children: ReactNode; entra: number; sale?: number; size?: number; color?: string; weight?: number; family?: string; style?: CSSProperties }) => {
  const f = useCurrentFrame();
  if (f < entra) return <div style={{ height: size * 1.12 }} />;
  const y = tw(f, entra, entra + 16, 110, 0) + (sale !== undefined ? tw(f, sale, sale + 10, 0, -115, E_IN) : 0);
  return (
    <div style={{ overflow: 'hidden', paddingTop: size * 0.14, marginTop: -size * 0.14, height: size * 1.12 + size * 0.14 }}>
      <div style={{ transform: `translateY(${y}%)`, fontFamily: family, fontWeight: weight, fontSize: size, lineHeight: 1.08, letterSpacing: family === 'Mona' ? '-0.035em' : '-0.01em', color, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', ...style }}>{children}</div>
    </div>
  );
};

// ---------- teléfono (igual que v4; pantalla de 430 × 932 pt bajo la barra de estado) ----------
const SW = 430;
const SB = 52;
const SH = SB + 932;
const K = 1.32;
const ANCHO = SW * K;
const BZ = ANCHO * 0.035;
const SBK = SB * K;
const PH_W = ANCHO + 2 * BZ;
const PH_H = SH * K + 2 * BZ;
const PX = 540 - PH_W / 2;
const PY = 540;
const pt = (x: number, y: number, py = PY): [number, number] => [PX + BZ + x * K, py + BZ + SBK + y * K];

const Telefono = ({ children, top }: { children: ReactNode; top: [string, string] }) => {
  const alto = SH * K;
  const b = BZ;
  const radio = ANCHO * 0.16;
  return (
    <div style={{ position: 'relative', width: ANCHO + b * 2, height: alto + b * 2 }}>
      <div style={{ position: 'absolute', left: '8%', right: '8%', bottom: -ANCHO * 0.05, height: ANCHO * 0.1, borderRadius: '50%', background: 'rgba(0,0,0,0.55)', filter: `blur(${ANCHO * 0.04}px)` }} />
      <div style={{ position: 'absolute', left: -ANCHO * 0.008, top: (alto + b * 2) * 0.2, width: ANCHO * 0.012, height: (alto + b * 2) * 0.05, borderRadius: 3, background: '#2c2a33' }} />
      <div style={{ position: 'absolute', left: -ANCHO * 0.008, top: (alto + b * 2) * 0.28, width: ANCHO * 0.012, height: (alto + b * 2) * 0.08, borderRadius: 3, background: '#2c2a33' }} />
      <div style={{ position: 'absolute', right: -ANCHO * 0.008, top: (alto + b * 2) * 0.25, width: ANCHO * 0.012, height: (alto + b * 2) * 0.11, borderRadius: 3, background: '#2c2a33' }} />
      <div style={{ position: 'absolute', inset: 0, borderRadius: radio, background: 'linear-gradient(145deg, #4a4752 0%, #1a191e 30%, #2d2b33 62%, #121115 100%)', boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,0.28), inset 0 0 0 4px #0b0a0e' }} />
      <div style={{ position: 'absolute', left: b, top: b, width: ANCHO, height: alto, borderRadius: radio - b, overflow: 'hidden', background: '#140b28' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: SBK + 2, background: `linear-gradient(90deg, ${top[0]}, ${top[1]})` }} />
        <div style={{ position: 'absolute', left: 0, top: SBK, width: ANCHO, height: alto - SBK, overflow: 'hidden' }}>{children}</div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: SBK, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `0 ${34 * K}px 0 ${44 * K}px`, color: '#fff', fontFamily: 'Jakarta', fontWeight: 700, fontSize: 16.5 * K }}>
          <span>9:41</span>
          <span style={{ display: 'flex', alignItems: 'flex-end', gap: 2.5 * K }}>
            {[0.4, 0.6, 0.8, 1].map((h) => (
              <span key={h} style={{ width: 3.4 * K, height: 11 * K * h, borderRadius: 1.5 * K, background: '#fff', display: 'inline-block' }} />
            ))}
            <span style={{ marginLeft: 7 * K, width: 25 * K, height: 12 * K, borderRadius: 3.5 * K, border: `${1.3 * K}px solid rgba(255,255,255,0.75)`, display: 'inline-block', position: 'relative' }}>
              <span style={{ position: 'absolute', left: 1.5 * K, top: 1.5 * K, bottom: 1.5 * K, width: '72%', borderRadius: 1.5 * K, background: '#fff' }} />
            </span>
          </span>
        </div>
        <div style={{ position: 'absolute', left: '50%', top: 11 * K, width: 122 * K, height: 35 * K, marginLeft: -61 * K, borderRadius: 30 * K, background: '#000' }} />
      </div>
    </div>
  );
};

const Movil = ({ children, ry = 0, rx = 0, s = 1, dy = 0, top = ['#1d1236', '#1d1236'] as [string, string], brillo = 1, style }: { children: ReactNode; ry?: number; rx?: number; s?: number; dy?: number; top?: [string, string]; brillo?: number; style?: CSSProperties }) => (
  <div style={{ position: 'absolute', left: PX, top: PY, width: PH_W, height: PH_H, transform: `translate(0px, ${dy}px) perspective(2600px) rotateY(${ry}deg) rotateX(${rx}deg) scale(${s})`, transformOrigin: '50% 50%', filter: brillo < 1 ? `brightness(${brillo})` : undefined, ...style }}>
    <Telefono top={top}>{children}</Telefono>
  </div>
);

// pantalla grabada: cuadro i de la grabación n
const Pantalla = ({ n, i }: { n: string; i: number }) => <Img src={cuadro(n, i)} style={{ position: 'absolute', left: 0, top: 0, width: ANCHO, height: 932 * K }} />;

// pieza que sale de la pantalla y se agranda (región en puntos de la app)
const Sale = ({ n, i, region, cx, cy, escala, p, py = PY, radio = 22 }: { n: string; i: number; region: [number, number, number, number]; cx: number; cy: number; escala: number; p: number; py?: number; radio?: number }) => {
  if (p <= 0) return null;
  const [x0, y0, x1, y1] = region;
  const w = x1 - x0;
  const h = y1 - y0;
  const [sx, sy] = pt(x0, y0, py);
  const k = K + (escala - K) * p;
  const left = sx + (cx - (w * escala) / 2 - sx) * p;
  const top = sy + (cy - (h * escala) / 2 - sy) * p;
  return (
    <div style={{ position: 'absolute', left, top, width: w * k, height: h * k, borderRadius: radio * (k / K), overflow: 'hidden', boxShadow: `0 ${40 * p}px ${90 * p}px rgba(0,0,0,${0.55 * p}), 0 0 0 ${2 * p}px rgba(255,255,255,0.14)`, transform: `rotate(${Math.sin(p * Math.PI) * -2}deg)` }}>
      <Img src={cuadro(n, i)} style={{ position: 'absolute', left: -x0 * k, top: -y0 * k, width: 430 * k, height: 932 * k }} />
    </div>
  );
};

// gente caminando (Mixkit 25890) a pantalla completa, con un acercamiento lento
const Toma = ({ desde = 0 }: { desde?: number }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <OffthreadVideo src={A('c25890.mp4')} muted trimBefore={desde} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${interpolate(f, [0, 150], [1.12, 1.02])})`, filter: 'contrast(1.06) saturate(1.08) brightness(0.92)' }} />
    </AbsoluteFill>
  );
};

// ---------- el aro de la app (copia de ProgressRing) ----------
const pasosEn = (f: number) => interpolate(f, [10, 90, 108], [0, 8000, 8432], { ...cl, easing: Easing.bezier(0.45, 0, 0.25, 1) });
export const CRUCES_V4A: number[] = (() => {
  const out: number[] = [];
  let prev = 0;
  for (let f = 0; f < 130; f += 0.25) {
    const k = Math.floor(pasosEn(f) / 1000);
    if (k > prev) {
      out.push(f);
      prev = k;
    }
  }
  return out;
})();
const VUELO = 13;
const Aro = ({ f, escala }: { f: number; escala: number }) => {
  const steps = pasosEn(f);
  const size = 250;
  const r = 108;
  const c = 2 * Math.PI * r;
  const ir = 80;
  const ic = 2 * Math.PI * ir;
  const prog = Math.min(1, steps / 8000);
  const ip = steps >= 8432 ? 0.432 : (steps % 1000) / 1000;
  const ang = 2 * Math.PI * ip;
  const tx = size / 2 + ir * Math.cos(ang);
  const ty = size / 2 + ir * Math.sin(ang);
  const llegaron = CRUCES_V4A.filter((t) => f >= t + VUELO).length;
  const ultimo = CRUCES_V4A.filter((t) => f >= t + VUELO).pop() ?? -99;
  const pop = interpolate(f - ultimo - VUELO, [0, 4, 16], [1, 1.22, 1], cl);
  const ola = (d: number) => {
    const w = interpolate(f, [90 + d, 90 + d + 39], [0, 1], { ...cl, easing: Easing.out(Easing.cubic) });
    return { opacity: interpolate(w, [0, 0.15, 1], [0, 0.65, 0]), transform: `scale(${0.9 + 0.32 * w})` };
  };
  return (
    <div style={{ position: 'relative', width: size, height: size, transform: `scale(${escala})`, transformOrigin: '0 0' }}>
      {[0, 8].map((d) => (
        <div key={d} style={{ position: 'absolute', inset: 0, borderRadius: 125, border: `3px solid ${PUNTOS}`, ...ola(d) }} />
      ))}
      <svg width={size} height={size} style={{ position: 'absolute', transform: 'rotate(-90deg)' }}>
        <circle cx={125} cy={125} r={r} stroke="rgba(255,255,255,0.1)" strokeWidth={26} fill="none" />
        <circle cx={125} cy={125} r={r} stroke={MENTA} strokeWidth={26} fill="none" strokeLinecap="round" strokeDasharray={`${c} ${c}`} strokeDashoffset={c - prog * c} opacity={prog > 0.002 ? 1 : 0} />
        <circle cx={125} cy={125} r={ir} stroke="rgba(255,255,255,0.12)" strokeWidth={7} fill="none" />
        {ip > 0.005 && (
          <>
            {[19, 14, 10].map((w, i) => (
              <circle key={w} cx={125} cy={125} r={ir} stroke={PUNTOS} strokeOpacity={[0.07, 0.11, 0.2][i]} strokeWidth={w} fill="none" strokeLinecap="round" strokeDasharray={`${ic} ${ic}`} strokeDashoffset={ic - ip * ic} />
            ))}
            <circle cx={125} cy={125} r={ir} stroke={PUNTOS} strokeWidth={7} fill="none" strokeLinecap="round" strokeDasharray={`${ic} ${ic}`} strokeDashoffset={ic - ip * ic} />
            <circle cx={tx} cy={ty} r={13} fill={PUNTOS} fillOpacity={0.18} />
            <circle cx={tx} cy={ty} r={9} fill={PUNTOS} fillOpacity={0.35} />
            <circle cx={tx} cy={ty} r={5} fill="#EFFFF9" />
          </>
        )}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 44, letterSpacing: -1.4, color: '#fff', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{miles(steps)}</div>
        <div style={{ fontFamily: 'Jakarta', fontWeight: 500, fontSize: 13, color: 'rgba(255,255,255,0.6)', marginTop: 4 }}>pasos hoy</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 8, padding: '4px 12px 4px 6px', borderRadius: 99, background: 'rgba(44,255,174,0.15)', transform: `scale(${pop})` }}>
          <Img src={MONEDA} style={{ width: 14, height: 14, borderRadius: 7 }} />
          <span style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: 12, color: PUNTOS, fontVariantNumeric: 'tabular-nums' }}>+{llegaron} {llegaron === 1 ? 'Punto' : 'Puntos'}</span>
        </div>
      </div>
      {CRUCES_V4A.map((t, i) => {
        const q = (f - t) / VUELO;
        if (q < 0 || q > 1) return null;
        const e = Easing.bezier(0.3, 0, 0.3, 1)(q);
        const x = 125 + (100 - 125) * e;
        const y = 45 + (163 - 45) * e - Math.sin(e * Math.PI) * 40;
        return <Img key={i} src={MONEDA} style={{ position: 'absolute', left: x - 11, top: y - 11, width: 22, height: 22, borderRadius: 11, transform: `scale(${1.4 - 0.6 * e}) rotate(${e * 360}deg)`, opacity: q > 0.92 ? 0 : 1 }} />;
      })}
    </div>
  );
};

// ================= ACTO 1 (0–390): pasos → Puntos → canje en La Galera =================
const AR = 2.35;
const CX0 = 540;
const CY0 = 1000;
const [RX1, RY1] = pt(215, 243);
const T_CANJE = 186;
const OK = T_CANJE + 98;
const CC = { x: 540, y: 1010, r: 270 };
// grabación canje/: «Canjear» 24, «Canjear por» 60, código 86-101 (4 8 2 1), toque 114, «¡Canjeado!» 116
const canjeIdx = (t: number) => {
  const tramos: [number, number, number, number][] = [
    [0, 20, 4, 24],
    [20, 40, 24, 60],
    [40, 52, 60, 86],
    [52, 80, 86, 114],
    [80, 98, 114, 120],
    [98, 140, 120, 128],
  ];
  for (const [a, b, ra, rb] of tramos) if (t < b) return ra + ((Math.max(a, t) - a) / (b - a)) * (rb - ra);
  return 128;
};
const DIG = [52, 57, 62, 67];
const CAJAS = [26, 126, 223, 322];

const Acto1 = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nace = spring({ frame: f - 40, fps, config: { damping: 13, mass: 0.8 } });
  const pulso = interpolate(f, [88, 92, 104], [1, 1.09, 1], { ...cl, easing: E_OUT });
  const golpe = interpolate(f, [90, 93, 104], [1, 1.03, 1], { ...cl, easing: E_OUT });
  const m = tw(f, 118, 146, 0, 1, E_IO);
  const esc = AR * nace * pulso * (1 - m) + K * m;
  const cx = CX0 + (RX1 - CX0) * m;
  const cy = CY0 + (RY1 - CY0) * m;
  const aroFuera = tw(f, 146, 152, 1, 0, E_IN);
  const movilIn = tw(f, 124, 146, 0, 1, E_IO);
  const video = 1 - tw(f, 116, 142, 0, 1, E_IO);
  const meta = tw(f, 90, 100, 0, 1, E_OUT);
  const giro = interpolate(f, [150, 176, 186, 204], [0, -16, -16, 0], { ...cl, easing: E_IO });
  const empuje = tw(f, T_CANJE - 4, T_CANJE + 10, 0, 1, E_IO);
  const dig = DIG.map((t) => T_CANJE + t);
  const aleja = tw(f, OK, OK + 18, 0, 1, E_IO);
  const sello = tw(f, OK + 2, OK + 22, 0, 1, Easing.bezier(0.22, 1, 0.36, 1));
  const foto = spring({ frame: f - OK - 6, fps, config: { damping: 14, mass: 0.7 } });
  const check = spring({ frame: f - OK - 16, fps, config: { damping: 9, mass: 0.5 } });
  const trazo = tw(f, OK + 18, OK + 30, 0, 1);
  const wipe = tw(f, 362, 390, 0, 1, Easing.bezier(0.7, 0, 0.3, 1));
  return (
    <AbsoluteFill style={{ backgroundColor: NEGRO, transform: `scale(${golpe})` }}>
      {/* gente caminando, a pantalla completa */}
      {f < 146 && (
        <AbsoluteFill style={{ opacity: video }}>
          <Toma desde={0} />
          <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(11,11,13,0.72) 0%, rgba(11,11,13,0.12) 32%, rgba(11,11,13,0.25) 60%, rgba(11,11,13,0.7) 100%)' }} />
          <div style={{ position: 'absolute', left: CX0 - 520, top: CY0 - 520, width: 1040, height: 1040, borderRadius: '50%', background: 'radial-gradient(circle, rgba(11,11,13,0.62) 0%, rgba(11,11,13,0.45) 45%, rgba(11,11,13,0) 70%)', opacity: nace }} />
        </AbsoluteFill>
      )}
      {f < 46 && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 800, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 46, opacity: 1 - tw(f, 36, 44, 0, 1, E_IN), transform: `scale(${1 - 0.25 * tw(f, 34, 44, 0, 1, E_IN)})` }}>
          {[
            ['Pasos', miles(pasosEn(f))],
            ['Puntos', String(Math.floor(pasosEn(f) / 1000))],
          ].map(([k, v], i) => (
            <div key={k} style={{ textAlign: 'center', opacity: tw(f, 4 + i * 5, 14 + i * 5, 0, 1), transform: `translateY(${tw(f, 4 + i * 5, 16 + i * 5, 40, 0)}px)` }}>
              <div style={{ fontFamily: 'Jakarta', fontWeight: 500, fontSize: 40, color: 'rgba(255,255,255,0.85)' }}>{k}</div>
              <div style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 128, color: i === 1 ? PUNTOS : '#fff', fontVariantNumeric: 'tabular-nums', lineHeight: 1.05, textShadow: '0 4px 30px rgba(0,0,0,0.35)' }}>{v}</div>
            </div>
          ))}
        </div>
      )}
      <div style={{ position: 'absolute', left: X, top: 170 }}>
        <Linea entra={6} sale={112}>Cada paso</Linea>
        <Linea entra={12} sale={114}>
          <span style={{ color: MENTA }}>suma.</span>
        </Linea>
      </div>
      <div style={{ position: 'absolute', left: X, top: 170 }}>
        <Linea entra={126} sale={T_CANJE - 6}>Tus pasos</Linea>
        <Linea entra={132} sale={T_CANJE - 4}>
          son <span style={{ color: MENTA }}>Puntos.</span>
        </Linea>
      </div>
      <div style={{ position: 'absolute', left: X, top: 170 }}>
        <Linea entra={T_CANJE + 6} sale={OK - 4}>Canjéalos</Linea>
        <Linea entra={T_CANJE + 12} sale={OK - 2}>
          en tu <span style={{ color: MENTA }}>local.</span>
        </Linea>
      </div>
      {f >= 88 && f < 140 &&
        [0, 7, 14].map((d) => {
          const w = interpolate(f, [90 + d, 132 + d], [0, 1], { ...cl, easing: Easing.out(Easing.cubic) });
          const r = 125 * AR * (1 + 0.9 * w);
          return <div key={d} style={{ position: 'absolute', left: CX0 - r, top: CY0 - r, width: r * 2, height: r * 2, borderRadius: '50%', border: `${4 - 2 * w}px solid ${PUNTOS}`, opacity: interpolate(w, [0, 0.1, 1], [0, 0.55, 0]) }} />;
        })}
      {f >= 88 && f < 124 && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: CY0 + 125 * AR + 50, display: 'flex', justifyContent: 'center', opacity: 1 - tw(f, 114, 122, 0, 1, E_IN) }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '18px 36px 18px 20px', borderRadius: 60, background: MENTA, transform: `scale(${spring({ frame: f - 90, fps, config: { damping: 10, mass: 0.5 } })})` }}>
            <div style={{ width: 52, height: 52, borderRadius: 26, background: NEGRO, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="30" height="30" viewBox="0 0 24 24">
                <path d="M5 12.5l4.5 4.5L19 7.5" stroke={MENTA} strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="24" strokeDashoffset={24 * (1 - meta)} />
              </svg>
            </div>
            <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 44, color: NEGRO }}>¡Meta cumplida!</span>
          </div>
        </div>
      )}
      {/* teléfono: Inicio → canje en La Galera */}
      {f >= 120 && f < OK + 30 && (
        <Movil ry={giro} s={1 - 0.22 * aleja} dy={aleja * 260} brillo={1 - 0.7 * aleja} top={['#2a1a4c', '#22153f']} style={{ opacity: movilIn * (1 - tw(f, OK + 10, OK + 26, 0, 1)) }}>
          <div style={{ position: 'absolute', inset: 0, transform: `translateX(${-empuje * ANCHO}px)` }}>
            <Pantalla n="inicio" i={100 + (f - 120) * 0.5} />
          </div>
          {f >= T_CANJE - 4 && (
            <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(1 - empuje) * ANCHO}px)` }}>
              <Pantalla n="canje" i={canjeIdx(f - T_CANJE)} />
            </div>
          )}
        </Movil>
      )}
      {f >= 40 && f < 152 && (
        <div style={{ position: 'absolute', left: cx - 125 * esc, top: cy - 125 * esc, opacity: aroFuera, transform: `rotate(${(1 - nace) * -120}deg)` }}>
          <Aro f={f} escala={esc} />
        </div>
      )}
      {/* fichas del código: salen de las casillas del teléfono */}
      {dig.map((t, i) => {
        const p = tw(f, t + 1, t + 13, 0, 1, E_OUT);
        if (p <= 0) return null;
        const [bx, by] = pt(CAJAS[i], 678);
        const bw = 80 * K;
        const bh = 62 * K;
        const tx = 540 + (i - 1.5) * 200 - 85;
        const ty = 1560;
        const va = tw(f, OK - 2 + i * 2, OK + 12 + i * 2, 0, 1, E_IN);
        const verde = tw(f, OK - 8, OK, 0, 1);
        const s = spring({ frame: f - t - 1, fps, config: { damping: 12, mass: 0.5 } });
        const left = bx + (tx - bx) * p;
        const top = by + (ty - by) * p;
        return (
          <div key={i} style={{ position: 'absolute', left: left + (CC.x - 85 - left) * va, top: top + (CC.y - 100 - top) * va, width: bw + (170 - bw) * p, height: bh + (200 - bh) * p, borderRadius: 18 + 16 * p, background: verde > 0 ? `color-mix(in srgb, ${MENTA} ${verde * 100}%, #1a1230)` : '#1a1230', boxShadow: `inset 0 0 0 ${2 + 3 * p}px ${MENTA}, 0 30px 60px rgba(0,0,0,${0.5 * p})`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${(0.85 + 0.15 * s) * (1 - 0.8 * va)})`, opacity: 1 - va }}>
            <span style={{ fontFamily: 'Mona', fontWeight: 800, fontSize: 40 + 92 * p, color: verde > 0.5 ? NEGRO : '#fff', lineHeight: 1 }}>{'4821'[i]}</span>
          </div>
        );
      })}
      {/* sello del canje confirmado */}
      {f >= OK && (
        <>
          {[0, 8].map((d) => {
            const w = interpolate(f, [OK + 14 + d, OK + 54 + d], [0, 1], { ...cl, easing: Easing.out(Easing.cubic) });
            const r = CC.r * (1 + 0.7 * w);
            return <div key={d} style={{ position: 'absolute', left: CC.x - r, top: CC.y - r, width: r * 2, height: r * 2, borderRadius: '50%', border: `4px solid ${PUNTOS}`, opacity: interpolate(w, [0, 0.1, 1], [0, 0.5, 0]) }} />;
          })}
          {Array.from({ length: 12 }).map((_, i) => {
            const q = tw(f, OK + 14, OK + 46, 0, 1, Easing.bezier(0.1, 0.8, 0.3, 1));
            const a = (i / 12) * Math.PI * 2 + 0.3;
            const d = CC.r * (1.05 + 0.75 * q) + (i % 3) * 30;
            if (q <= 0) return null;
            return <Img key={i} src={MONEDA} style={{ position: 'absolute', left: CC.x + Math.cos(a) * d - 26, top: CC.y + Math.sin(a) * d - 26, width: 52, height: 52, borderRadius: 26, opacity: 1 - tw(f, OK + 34, OK + 52, 0, 1), transform: `rotate(${q * 540}deg) scale(${0.6 + 0.6 * (1 - q)})` }} />;
          })}
          <svg width={CC.r * 2 + 60} height={CC.r * 2 + 60} style={{ position: 'absolute', left: CC.x - CC.r - 30, top: CC.y - CC.r - 30, transform: 'rotate(-90deg)' }}>
            <circle cx={CC.r + 30} cy={CC.r + 30} r={CC.r} stroke="rgba(255,255,255,0.1)" strokeWidth={34} fill="none" opacity={sello} />
            <circle cx={CC.r + 30} cy={CC.r + 30} r={CC.r} stroke={MENTA} strokeWidth={34} fill="none" strokeLinecap="round" strokeDasharray={`${2 * Math.PI * CC.r * sello} ${2 * Math.PI * CC.r}`} />
          </svg>
          <div style={{ position: 'absolute', left: CC.x - CC.r + 30, top: CC.y - CC.r + 30, width: (CC.r - 30) * 2, height: (CC.r - 30) * 2, borderRadius: '50%', overflow: 'hidden', transform: `scale(${foto})` }}>
            <Img src={A('fotos/galera_sal.jpg')} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.35 - 0.2 * foto})` }} />
          </div>
          <div style={{ position: 'absolute', left: CC.x + CC.r * 0.62, top: CC.y + CC.r * 0.5, width: 140, height: 140, borderRadius: 70, background: MENTA, boxShadow: `0 0 0 10px ${NEGRO}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${check})` }}>
            <svg width="80" height="80" viewBox="0 0 24 24">
              <path d="M5 12.5l4.5 4.5L19 7.5" stroke={NEGRO} strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="24" strokeDashoffset={24 * (1 - trazo)} />
            </svg>
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: CC.y + CC.r + 90, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Linea entra={OK + 12} sale={358} size={104} weight={900}>
              ¡Canje confirmado!
            </Linea>
            <div style={{ height: 18 }} />
            <Linea entra={OK + 18} sale={358} size={44} family="Jakarta" weight={800} color={MENTA}>
              2 salteñas gratis en La Galera
            </Linea>
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 230, display: 'flex', justifyContent: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, opacity: tw(f, OK + 20, OK + 32, 0, 1) * (1 - tw(f, 350, 358, 0, 1)), transform: `translateY(${tw(f, OK + 20, OK + 34, -30, 0)}px)` }}>
              <Img src={logo('galera-logo.png')} style={{ width: 84, height: 84, borderRadius: 42, background: '#fff' }} />
              <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 46, color: '#fff' }}>Salteñería La Galera</span>
            </div>
          </div>
        </>
      )}
      {f >= 362 && <div style={{ position: 'absolute', left: CC.x - CC.r - 1500 * wipe, top: CC.y - CC.r - 1500 * wipe, width: (CC.r + 1500 * wipe) * 2, height: (CC.r + 1500 * wipe) * 2, borderRadius: '50%', background: MENTA, opacity: tw(f, 362, 366, 0, 1) }} />}
    </AbsoluteFill>
  );
};

// ================= ACTO 2 (390–660): los locales giran alrededor del círculo =================
// todos los locales de hoy; los 3 primeros (los del canje y los premios) más grandes
const INTERIOR = ['galera-logo.png', 'rouss-logo.jpg', 'luzdevida-logo.jpg', 'heybubble-logo.png', 'ulu-logo.jpg', 'mush-logo.jpg', 'kava-logo.jpg', 'chacha-logo.jpg', 'sabor-logo.jpg'];
const EXTERIOR = ['pitza-logo.jpg', 'burgershop-logo.jpg', 'fripaps-logo.jpeg', 'billarmania-logo.jpg', 'mimo-logo.jpg', 'cancheritos-logo.png', 'bros-logo.jpg', 'sportline-logo.jpg', 'viena-logo.jpg', 'viviana-logo.jpg', 'bloom-logo.jpeg', 'elite-logo.jpg', 'armybox-logo.jpg', 'befit-logo.png'];
const TODOS = [...INTERIOR, ...EXTERIOR];
const OR = { x: 540, y: 1040 };
const T_LISTA = 84;
const T_TARJ = 168;
type Tarj = { k: string; img: string; pos: string; z?: number; local: string; premio: string[]; pts: number; detalle: string };
const TARJ: Tarj[] = [
  { k: 'rouss-logo.jpg', img: 'fotos/rouss_flat.jpg', pos: '50% 45%', local: 'Rouss Cafe', premio: ['Flat White'], pts: 40, detalle: 'Gratis' },
  { k: 'galera-logo.png', img: 'fotos/galera_sal.jpg', pos: '50% 50%', local: 'Salteñería La Galera', premio: ['2 salteñas'], pts: 15, detalle: 'Gratis' },
  { k: 'luzdevida-logo.jpg', img: 'fotos/luz_cover.jpg', pos: '70% 40%', local: 'Fisioterapia Luz de Vida', premio: ['Masaje', 'de descarga'], pts: 100, detalle: '50% de descuento' },
];

const Acto2 = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const giro = f * 0.9;
  const absorbe = tw(f, T_LISTA - 20, T_LISTA - 2, 0, 1, E_IN);
  const sube = tw(f, T_LISTA - 14, T_LISTA + 10, 1, 0, E_OUT);
  const deriva = interpolate(f, [T_LISTA, T_TARJ], [14, -10], { ...cl, easing: E_IO });
  const baja = tw(f, T_TARJ - 6, T_TARJ + 14, 0, 1, E_IN);
  const centro = spring({ frame: f - 2, fps, config: { damping: 12, mass: 0.6 } });
  const orbita = (lista: string[], r: number, d0: number, dir: number, off: number, base: number) =>
    lista.map((k, i) => {
      const s = spring({ frame: f - base - i * 1.1, fps, config: { damping: 11, mass: 0.55 } });
      const a = (i / lista.length) * 360 + giro * dir - 90 + off;
      const rr = r * s * (1 - absorbe);
      const x = OR.x + Math.cos((a * Math.PI) / 180) * rr;
      const y = OR.y + Math.sin((a * Math.PI) / 180) * rr;
      const d = d0 === 150 && i < 3 ? 170 : d0;
      return (
        <div key={k} style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, width: d, height: d, borderRadius: '50%', overflow: 'hidden', background: '#fff', transform: `scale(${s * (1 - absorbe * 0.8)})`, boxShadow: '0 16px 36px rgba(11,11,13,0.2)' }}>
          <Img src={logo(k)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
      );
    });
  return (
    <AbsoluteFill style={{ backgroundColor: MENTA }}>
      {f < T_LISTA + 4 && (
        <>
          <div style={{ position: 'absolute', left: X, top: 170 }}>
            <Linea entra={4} sale={T_LISTA - 14} color={NEGRO}>
              Tus locales
            </Linea>
            <Linea entra={10} sale={T_LISTA - 12} color={NEGRO}>
              favoritos.
            </Linea>
          </div>
          {[270, 445].map((r) => (
            <div key={r} style={{ position: 'absolute', left: OR.x - r, top: OR.y - r, width: r * 2, height: r * 2, borderRadius: '50%', border: '3px solid rgba(11,11,13,0.14)', transform: `scale(${centro * (1 - absorbe)})` }} />
          ))}
          <div style={{ position: 'absolute', left: OR.x - 120, top: OR.y - 120, width: 240, height: 240, borderRadius: '50%', overflow: 'hidden', transform: `scale(${centro * (1 + 0.15 * absorbe)})`, boxShadow: '0 20px 50px rgba(32,10,82,0.35)' }}>
            <Img src={staticFile('t15/logo-solo-morado.png')} style={{ width: '100%', height: '100%' }} />
          </div>
          {orbita(INTERIOR, 270, 150, 1, 0, 8)}
          {orbita(EXTERIOR, 445, 124, -0.7, 10, 12)}
          <div style={{ position: 'absolute', left: X, top: 1620, opacity: tw(f, 26, 40, 0, 1) * (1 - tw(f, T_LISTA - 18, T_LISTA - 10, 0, 1, E_IN)) }}>
            <div style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: ETIQUETA, color: 'rgba(11,11,13,0.78)' }}>Café, salteñas, comida, deporte y salud.</div>
          </div>
        </>
      )}
      {f >= T_LISTA - 14 && f < T_TARJ + 16 && (
        <>
          <div style={{ position: 'absolute', left: X, top: 170 }}>
            <Linea entra={T_LISTA + 2} sale={T_TARJ - 8} color={NEGRO}>
              Encuéntralos
            </Linea>
            <Linea entra={T_LISTA + 8} sale={T_TARJ - 6} color={NEGRO}>
              cerca de ti.
            </Linea>
          </div>
          <Movil ry={deriva} rx={4} dy={sube * 1300 + baja * 1400} s={(1 - 0.15 * baja) * (0.6 + 0.4 * (1 - sube))} top={['#24183d', '#24183d']}>
            <Pantalla n="lista" i={(f - (T_LISTA - 14)) * 0.62} />
          </Movil>
        </>
      )}
      {f >= T_TARJ - 4 && <Premios f={f - T_TARJ} />}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: tw(f, 252, 270, 0, 1920, E_IO), background: MORADO }} />
    </AbsoluteFill>
  );
};

const Tarjeta = ({ t, f }: { t: Tarj; f: number }) => {
  const zoom = interpolate(f, [0, 40], [1.12, 1.02], { ...cl, easing: E_OUT });
  const chip = tw(f, 8, 20, 0, 1);
  return (
    <div style={{ width: 880, borderRadius: 56, overflow: 'hidden', background: TARJETA }}>
      <div style={{ height: 560, overflow: 'hidden', position: 'relative' }}>
        <Img src={A(t.img)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: t.pos, transform: `scale(${zoom * (t.z ?? 1)})` }} />
      </div>
      <div style={{ position: 'relative', padding: '96px 56px 56px 56px' }}>
        <div style={{ position: 'absolute', left: 48, top: -84, width: 160, height: 160, borderRadius: 80, overflow: 'hidden', background: '#fff', boxShadow: `0 0 0 8px ${TARJETA}` }}>
          <Img src={logo(t.k)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <div style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: ETIQUETA, color: 'rgba(255,255,255,0.7)' }}>{t.local}</div>
        <div style={{ fontFamily: 'Mona', fontWeight: 800, fontSize: 84, lineHeight: 1.0, letterSpacing: '-0.03em', color: '#fff', marginTop: 14, height: 84 * 2 }}>
          {t.premio.map((l) => (
            <div key={l}>{l}</div>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 22, marginTop: 30, opacity: chip, transform: `translateY(${(1 - chip) * 24}px)` }}>
          <div style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 40, color: NEGRO, background: MENTA, padding: '12px 30px', borderRadius: 40, fontVariantNumeric: 'tabular-nums' }}>{t.pts} Puntos</div>
          <div style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: 40, color: '#fff' }}>{t.detalle}</div>
        </div>
      </div>
    </div>
  );
};

const Premios = ({ f }: { f: number }) => {
  const P = 28;
  return (
    <>
      <div style={{ position: 'absolute', left: X, top: 170 }}>
        <Linea entra={T_TARJ + 2} sale={T_TARJ + 78} color={NEGRO}>
          Premios
        </Linea>
        <Linea entra={T_TARJ + 8} sale={T_TARJ + 80} color={NEGRO}>
          de verdad.
        </Linea>
      </div>
      {/* abajo: los logos de todos los locales pasan despacio */}
      <div style={{ position: 'absolute', left: 0, top: 1650, display: 'flex', gap: 30, transform: `translateX(${-f * 3.2 + tw(f, 0, 24, 300, 0)}px)`, opacity: tw(f, 0, 20, 0, 1) }}>
        {[...TODOS, ...TODOS].map((k, i) => (
          <div key={i} style={{ width: 120, height: 120, borderRadius: 60, overflow: 'hidden', flex: 'none', background: '#fff' }}>
            <Img src={logo(k)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        ))}
      </div>
      {TARJ.map((t, i) => {
        const a = i * P;
        if (f < a - 6 || f > a + P + 16) return null;
        const entra = i === 0 ? tw(f, -4, 16, 1, 0, E_OUT) : tw(f, a, a + 16, 1, 0);
        const sale = i === TARJ.length - 1 ? tw(f, 78, 92, 0, 1, E_IN) : tw(f, a + P, a + P + 14, 0, 1, E_IN);
        const x = i === 0 ? -sale * 1150 : entra * 1050 - sale * 1150;
        const y = i === 0 ? entra * 700 : 0;
        const sc = i === 0 ? 0.55 + 0.45 * (1 - entra) : 1;
        const rot = (i === 0 ? 0 : entra * 9) - sale * 9;
        return (
          <div key={t.k} style={{ position: 'absolute', left: 100, top: 520, transform: `translate(${x}px, ${y}px) rotate(${rot}deg) scale(${sc})`, transformOrigin: '50% 120%' }}>
            <Tarjeta t={t} f={f - a} />
          </div>
        );
      })}
    </>
  );
};

// ================= ACTO 3 (660–960): comunidad y todo lo demás =================
type Panel = { s: number; palabra: string[]; nota?: string; n: string; trim: number; rate?: number; sale?: { region: [number, number, number, number]; cx: number; cy: number; escala: number } };
const PANELES: Panel[] = [
  { s: 0, palabra: ['Ruta', 'del mes'], nota: 'Visita locales y entra al sorteo', n: 'ruta', trim: 10, sale: { region: [10, 556, 420, 698], cx: 540, cy: 1560, escala: 2.35 } },
  { s: 45, palabra: ['Grupos'], nota: 'Metas en equipo', n: 'grupos', trim: 0, rate: 0.8, sale: { region: [14, 250, 416, 405], cx: 540, cy: 1180, escala: 2.35 } },
  { s: 80, palabra: ['Tu grupo'], nota: 'Quién va primero esta semana', n: 'grupos', trim: 100, rate: 0.3, sale: { region: [20, 62, 410, 338], cx: 540, cy: 1180, escala: 2.35 } },
  { s: 120, palabra: ['Ranking', 'global'], nota: 'Con amigos y toda la ciudad', n: 'ranking', trim: 30, rate: 0.6, sale: { region: [10, 395, 420, 670], cx: 540, cy: 1480, escala: 2.35 } },
  { s: 162, palabra: ['Chat'], nota: 'Hablen y organicen la caminata', n: 'chat', trim: 14, sale: { region: [12, 496, 420, 628], cx: 540, cy: 1300, escala: 2.45 } },
  { s: 197, palabra: ['Insignias'], nota: 'Sube de nivel en tus locales', n: 'insignias', trim: 20, sale: { region: [14, 300, 416, 465], cx: 540, cy: 1180, escala: 2.35 } },
  { s: 227, palabra: ['Racha'], nota: 'Camina todos los días', n: 'racha', trim: 40, sale: { region: [16, 445, 414, 700], cx: 540, cy: 1380, escala: 2.35 } },
  { s: 257, palabra: ['Eventos'], n: 'eventos', trim: 10 },
];
const FIN3 = 300;
const Z0 = 280;
const idxPanel = (p: Panel, f: number) => p.trim + (f - (p.s - 10)) * (p.rate ?? 1);
const Acto3 = () => {
  const f = useCurrentFrame();
  let ry = Math.sin(f / 40) * 4;
  PANELES.forEach((p, i) => {
    if (i === 0) return;
    ry += interpolate(f - p.s, [-6, 0, 10], [0, -14, 0], { ...cl, easing: E_IO });
  });
  const entra = tw(f, 0, 18, 1, 0, E_OUT);
  const z = tw(f, Z0, FIN3, 0, 1, E_IN);
  const negro = tw(f, Z0 - 1, Z0 + 8, 0, 1);
  return (
    <AbsoluteFill style={{ backgroundColor: MORADO, overflow: 'hidden' }}>
      {PANELES.map((p, i) => {
        const fin = PANELES[i + 1]?.s ?? Z0 + 4;
        if (f < p.s - 2 || f > fin + 12) return null;
        return (
          <div key={i} style={{ position: 'absolute', left: X, top: 150 }}>
            {p.palabra.map((l, j) => (
              <Linea key={l} entra={p.s + 3 + j * 3} sale={fin - 11 + j * 2} size={140} weight={900}>
                {l}
              </Linea>
            ))}
            {p.nota && (
              <div style={{ marginTop: 14 }}>
                <Linea entra={p.s + 8} sale={fin - 12} size={ETIQUETA} family="Jakarta" weight={700} color={MENTA}>
                  {p.nota}
                </Linea>
              </div>
            )}
          </div>
        );
      })}
      <Movil ry={ry * (1 - z)} dy={entra * 1400 + 80} s={1 + z * 5.5} top={['#1b1230', '#1b1230']}>
        {PANELES.map((p, i) => {
          const fin = PANELES[i + 1]?.s ?? 330;
          if (f < p.s - 10 || f > fin + 2) return null;
          const dentro = i === 0 ? 0 : tw(f, p.s - 6, p.s + 6, 1, 0, E_IO);
          const fuera = tw(f, fin - 6, fin + 6, 0, 1, E_IO);
          return (
            <div key={i} style={{ position: 'absolute', inset: 0, transform: `translateX(${(dentro - fuera) * ANCHO}px)` }}>
              <Pantalla n={p.n} i={idxPanel(p, f)} />
            </div>
          );
        })}
        <div style={{ position: 'absolute', inset: -4, background: NEGRO, opacity: negro }} />
      </Movil>
      {PANELES.map((p, i) => {
        if (!p.sale) return null;
        const fin = PANELES[i + 1]?.s ?? 330;
        const pr = tw(f, p.s + (i === 0 ? 16 : 7), p.s + (i === 0 ? 28 : 19), 0, 1, E_OUT) * (1 - tw(f, fin - 9, fin - 1, 0, 1, E_IN));
        return <Sale key={i} n={p.n} i={idxPanel(p, f)} region={p.sale.region} cx={p.sale.cx} cy={p.sale.cy} escala={p.sale.escala} p={pr} py={PY + 80} radio={22} />;
      })}
    </AbsoluteFill>
  );
};

// ================= CIERRE (960–1155): el de «Así funciona» v1 que le gustó =================
const Titulo = ({ f, en, a, b, top, size }: { f: number; en: number; a: ReactNode; b?: ReactNode; top: number; size: number }) => {
  if (f < en) return null;
  const e = sp(f - en, 14, 0.5);
  const e2 = sp(f - en - 4, 14, 0.5);
  const st = (k: number) => ({ opacity: Math.min(1, k * 1.6), filter: `blur(${(1 - Math.min(1, k)) * 10}px)`, transform: `translateY(${(1 - k) * 36}px)` });
  return (
    <div style={{ position: 'absolute', left: 40, right: 40, top, textAlign: 'center', fontFamily: 'Mona', fontWeight: 800, fontSize: size, lineHeight: 1.05, letterSpacing: -2, textShadow: '0 6px 30px rgba(0,0,0,0.45)' }}>
      <div style={{ color: '#fff', ...st(e) }}>{a}</div>
      {b && <div style={{ color: MENTA, ...st(e2) }}>{b}</div>}
    </div>
  );
};
const GOLPE = 120;
const Cierre = () => {
  const f = useCurrentFrame();
  const logoS = sp(f - 4, 11, 0.6);
  const g = f >= GOLPE ? Math.exp(-(f - GOLPE) / 8) : 0;
  const late = f >= GOLPE ? 1 + 0.08 * Math.exp(-(f - GOLPE) / 6) : 1;
  const chip = sp(f - GOLPE, 9, 0.5);
  const apoyo = tw(f, 30, 40, 0, 1);
  const a = Math.sin(f / 40) * 60;
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, #24164c 0%, #170f2a 50%, #0e0818 100%)' }}>
      <div style={{ position: 'absolute', left: -300 + a, top: 140, width: 900, height: 900, borderRadius: 999, background: 'radial-gradient(circle, rgba(124,82,230,0.28), transparent 65%)' }} />
      <div style={{ position: 'absolute', right: -320 - a, top: 1050, width: 1000, height: 1000, borderRadius: 999, background: 'radial-gradient(circle, rgba(98,240,182,0.10), transparent 65%)' }} />
      <div style={{ position: 'absolute', left: 540 - 140, top: 250, width: 280, height: 280, borderRadius: 999, overflow: 'hidden', transform: `scale(${logoS * late})`, boxShadow: '0 0 0 2px rgba(255,255,255,0.1), 0 30px 70px rgba(0,0,0,0.5)' }}>
        <Img src={staticFile('t15/logo-solo-morado.png')} style={{ width: '100%', height: '100%' }} />
      </div>
      <Titulo f={f} en={12} a="Cada paso" b="suma." top={590} size={124} />
      <div style={{ position: 'absolute', left: 70, right: 70, top: 880, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 700, fontSize: 42, lineHeight: 1.25, color: TXT, opacity: apoyo, filter: `blur(${(1 - apoyo) * 8}px)` }}>Tus pasos son Puntos</div>
      {f >= GOLPE && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 975, display: 'flex', justifyContent: 'center', opacity: Math.min(1, chip * 1.6), transform: `scale(${0.6 + 0.4 * chip})` }}>
          <div style={{ padding: '16px 44px', borderRadius: 999, background: MENTA, color: '#12281F', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 46, letterSpacing: 3 }}>DESCÁRGALA GRATIS</div>
        </div>
      )}
      <Tiendas f={f} en={GOLPE + 6} top={1110} />
      <Baifo pose="3d-festeja.png" cx={540} base={1760} alto={interpolate(sp(f - 40, 10, 0.5), [0, 1], [0, 400], cl)} style={{ transform: `translateY(${-Math.abs(Math.sin((f / 15) * Math.PI)) * 36}px)` }} />
      {g > 0.01 && <div style={{ position: 'absolute', inset: 0, background: `rgba(98,240,182,${g * 0.16})` }} />}
      {/* entra desde el negro del teléfono */}
      <AbsoluteFill style={{ background: NEGRO, opacity: 1 - tw(f, 0, 10, 0, 1, E_IO) }} />
    </AbsoluteFill>
  );
};

export const V4Actual = ({ audio = true }: { audio?: boolean }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: NEGRO }}>
      <Sequence durationInFrames={390}>
        <Acto1 />
      </Sequence>
      <Sequence from={390} durationInFrames={270}>
        <Acto2 />
      </Sequence>
      <Sequence from={660} durationInFrames={FIN3}>
        <Acto3 />
      </Sequence>
      <Sequence from={960}>
        <Cierre />
      </Sequence>
      {f > DUR_V4A - 12 && <AbsoluteFill style={{ background: `rgba(14,8,24,${interpolate(f, [DUR_V4A - 12, DUR_V4A - 1], [0, 1], cl)})` }} />}
      {audio && <Audio src={staticFile('asi/mezcla-v4a.wav')} />}
    </AbsoluteFill>
  );
};
