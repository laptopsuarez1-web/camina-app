import { AbsoluteFill, Audio, Img, interpolate, useCurrentFrame } from 'remotion';
import { Baifo, E_IN, E_IO, FONDO, LILA, MENTA, S, Tiendas, Titular, TXT, cl, miles, sp, tw } from './kit15';

// Reel 06 «Podio» (15 s): amigos, ranking semanal y grupos. Mismo podio con corona que tiene la app en Grupos.
// «Tu amigo dice que camina más que tú.» → Baifo (Tú) está 3.º → camina, pasa a tu prima y a tu amigo, se lleva la corona
// → «Gana la semana.» → «Arma tu grupo. Caminen juntos.»: aro de la meta del grupo con los amigos → cierre.
// Música: Mixkit 983 «Funky Martian» desde 0 s (129,2 BPM; un tiempo = 13,93 cuadros desde 1,35).
export const DUR_PODIO = 450;
export const BT_P = 13.93;
export const B = (k: number) => Math.round(1.35 + BT_P * k);
export const AH = B(8);
export const SW1 = B(12);
export const SW2 = B(16);
export const GRUPO = B(20);
export const META_G = B(24);
export const FIN = B(25);
export const GOLPE = B(30);

const ORO = '#F7C948';
const BASE_Y = 1430;
// puestos: 0 = 1.º (centro), 1 = 2.º (izquierda), 2 = 3.º (derecha)
const PUESTO = [
  { x: 540, alto: 400, color: ['#2A8C72', '#17594A'] },
  { x: 262, alto: 300, color: ['#3A2C52', '#261C38'] },
  { x: 818, alto: 240, color: ['#3A2C52', '#261C38'] },
];
const ANCHO = 262;

type Quien = 'amigo' | 'prima' | 'tu';
const NOMBRE: Record<Quien, string> = { amigo: 'Tu amigo', prima: 'Tu prima', tu: 'Tú' };

// en qué puesto está cada uno, con el momento del cambio
const puestoDe = (q: Quien, f: number): { de: number; a: number; t: number } => {
  if (q === 'tu') return f < SW1 - 8 ? { de: 2, a: 2, t: 0 } : f < SW2 - 8 ? { de: 2, a: 1, t: SW1 } : { de: 1, a: 0, t: SW2 };
  if (q === 'prima') return f < SW1 - 8 ? { de: 1, a: 1, t: 0 } : { de: 1, a: 2, t: SW1 };
  return f < SW2 - 8 ? { de: 0, a: 0, t: 0 } : { de: 0, a: 1, t: SW2 };
};

const pasosDe = (q: Quien, f: number) => {
  if (q === 'amigo') return 61073;
  if (q === 'prima') return 49102;
  if (f < B(9)) return 48330;
  if (f < SW1) return interpolate(f, [B(9), SW1], [48330, 49250], { ...cl, easing: E_IN });
  if (f < SW2) return interpolate(f, [SW1, SW2], [49250, 61240], { ...cl, easing: E_IO });
  return interpolate(f, [SW2, GRUPO], [61240, 61380], cl);
};

const subida = (f: number, i: number) => sp(f - 2 - i * 4, 13, 0.7);

// posición (x, y de los pies) de cada uno, con salto en arco cuando cambia de puesto
const pos = (q: Quien, f: number) => {
  const { de, a, t } = puestoDe(q, f);
  const p = de === a ? 1 : tw(f, t - 8, t + 4, 0, 1, E_IO);
  const sube = subida(f, a);
  const y0 = BASE_Y - PUESTO[de].alto * subida(f, de);
  const y1 = BASE_Y - PUESTO[a].alto * sube;
  const x = interpolate(p, [0, 1], [PUESTO[de].x, PUESTO[a].x]);
  const y = interpolate(p, [0, 1], [y0, y1]) - Math.sin(p * Math.PI) * (de === a ? 0 : 190);
  return { x, y, p, salta: de !== a && p > 0 && p < 1 };
};

const Corona = ({ x, y, s = 1, rot = 0 }: { x: number; y: number; s?: number; rot?: number }) => (
  <svg width={110} height={80} viewBox="0 0 110 80" style={{ position: 'absolute', left: x - 55, top: y - 80, transform: `scale(${s}) rotate(${rot}deg)`, transformOrigin: '50% 100%', overflow: 'visible', filter: `drop-shadow(0 0 14px rgba(247,201,72,0.55))` }}>
    <path d="M8 70 L4 18 L30 40 L55 6 L80 40 L106 18 L102 70 Z" fill={ORO} stroke="#C99A1E" strokeWidth={3} strokeLinejoin="round" />
    <rect x={8} y={62} width={94} height={12} rx={4} fill="#E0AE2C" />
    {[30, 55, 80].map((cx) => (
      <circle key={cx} cx={cx} cy={52} r={6} fill="#fff" opacity={0.85} />
    ))}
  </svg>
);

const Avatar = ({ letra, x, y, s = 1 }: { letra: string; x: number; y: number; s?: number }) => (
  <div style={{ position: 'absolute', left: x - 70, top: y - 150, width: 140, height: 140, borderRadius: 999, background: MENTA, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${s})`, transformOrigin: '50% 100%', boxShadow: '0 0 0 6px rgba(22,16,31,0.9), 0 16px 30px rgba(0,0,0,0.45)' }}>
    <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 66, color: '#0E3B2E' }}>{letra}</span>
  </div>
);

const Bloque = ({ f, i, quien }: { f: number; i: number; quien: Quien }) => {
  const P = PUESTO[i];
  const h = P.alto * subida(f, i);
  const pasos = pasosDe(quien, f);
  const esTu = quien === 'tu';
  return (
    <div style={{ position: 'absolute', left: P.x - ANCHO / 2, top: BASE_Y - h, width: ANCHO, height: h + 400, borderRadius: '28px 28px 0 0', overflow: 'hidden', background: `linear-gradient(180deg,${P.color[0]},${P.color[1]} 70%)`, boxShadow: `inset 0 3px 0 rgba(255,255,255,0.16), 0 -10px 40px rgba(0,0,0,0.35)${i === 0 ? ', 0 0 60px rgba(98,240,182,0.18)' : ''}` }}>
      <div style={{ textAlign: 'center', marginTop: 26, fontFamily: 'Mona', fontWeight: 900, fontSize: 110, lineHeight: 1, color: i === 0 ? '#E9FFF6' : TXT }}>{i + 1}</div>
      <div key={quien} style={{ textAlign: 'center', marginTop: 14, fontFamily: 'Jakarta', fontWeight: 800, fontSize: 34, color: esTu ? MENTA : 'rgba(240,235,250,0.85)' }}>{NOMBRE[quien]}</div>
      <div style={{ textAlign: 'center', marginTop: 2, fontFamily: 'Mona', fontWeight: 800, fontSize: 40, color: esTu ? MENTA : 'rgba(240,235,250,0.7)', fontVariantNumeric: 'tabular-nums' }}>{miles(pasos)}</div>
      <div style={{ textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 700, fontSize: 26, color: 'rgba(240,235,250,0.5)' }}>pasos</div>
    </div>
  );
};

const Podio = ({ f }: { f: number }) => {
  // quién está en cada puesto (para los rótulos): cambia a mitad del salto
  const en = (i: number): Quien => {
    const qs: Quien[] = ['amigo', 'prima', 'tu'];
    return qs.find((q) => {
      const { de, a, t } = puestoDe(q, f);
      return (f >= t - 2 ? a : de) === i;
    })!;
  };
  const tu = pos('tu', f);
  const amigo = pos('amigo', f);
  const prima = pos('prima', f);
  const pose = f < AH ? '3d-confundido.png' : f < SW2 ? '3d-camina.png' : '3d-festeja.png';
  const cambio = f < AH ? 0 : f < SW2 ? AH : SW2;
  const pop = sp(f - cambio, 10, 0.5);
  const anda = pose === '3d-camina.png' && !tu.salta ? Math.abs(Math.sin(((f - cambio) / BT_P) * Math.PI)) : 0;
  const fiesta = pose === '3d-festeja.png' && !tu.salta ? Math.abs(Math.sin(((f - cambio) / BT_P) * Math.PI)) : 0;
  const altoB = 300;
  const aparece = (k: number) => sp(f - 14 - k * 5, 11, 0.5);
  // corona: en la cabeza del amigo y vuela a Baifo en el segundo cambio
  const vuela = tw(f, SW2 - 4, SW2 + 6, 0, 1, E_IO);
  const cabezaTu = { x: tu.x + 6, y: tu.y - altoB * 0.86 - fiesta * 34 - anda * 16 };
  const cabezaAmigo = { x: amigo.x, y: amigo.y - 150 };
  const cx = interpolate(vuela, [0, 1], [cabezaAmigo.x, cabezaTu.x]);
  const cy = interpolate(vuela, [0, 1], [cabezaAmigo.y, cabezaTu.y]) - Math.sin(vuela * Math.PI) * 220;
  const corona = sp(f - 26, 10, 0.5);
  return (
    <>
      {[0, 1, 2].map((i) => (
        <Bloque key={i} f={f} i={i} quien={en(i)} />
      ))}
      <Avatar letra="S" x={prima.x} y={prima.y} s={aparece(1)} />
      <Avatar letra="J" x={amigo.x} y={amigo.y} s={aparece(0)} />
      <Baifo pose={pose} cx={tu.x} base={tu.y + 6} alto={altoB} style={{ transform: `translateY(${-anda * 16 - fiesta * 34}px) rotate(${tu.salta ? (tu.p - 0.5) * -24 : pose === '3d-confundido.png' ? Math.sin(f / 7) * 4 : 0}deg) scale(${aparece(2) * (0.86 + 0.14 * pop)})` }} />
      {f >= 26 && <Corona x={cx} y={cy} s={corona * (1 + 0.25 * Math.exp(-Math.max(0, f - SW2 - 6) / 6) * (f >= SW2 + 6 ? 1 : 0))} rot={Math.sin(vuela * Math.PI) * 30} />}
    </>
  );
};

const AMIGOS = ['J', 'S', 'V', 'A', 'D', 'C'];
const Grupo = ({ f }: { f: number }) => {
  const en = sp(f - GRUPO, 12, 0.6);
  const llena = tw(f, GRUPO + 10, META_G, 0, 1, E_IO);
  const total = 312387 * llena;
  const R = 250;
  const C = 2 * Math.PI * R;
  const ok = f >= META_G ? sp(f - META_G, 10, 0.5) : 0;
  const late = f >= META_G ? 1 + 0.06 * Math.exp(-(f - META_G) / 6) : 1;
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: en }}>
      <div style={{ position: 'absolute', left: 540 - 320, top: 960 - 320, width: 640, height: 640, transform: `scale(${(0.7 + 0.3 * en) * late})` }}>
        <svg width={640} height={640} viewBox="0 0 640 640" style={{ overflow: 'visible' }}>
          <circle cx={320} cy={320} r={R} stroke="rgba(255,255,255,0.08)" strokeWidth={34} fill="none" />
          <circle cx={320} cy={320} r={R} stroke={MENTA} strokeWidth={34} fill="none" strokeLinecap="round" strokeDasharray={`${C * Math.min(1, llena / 0.96)} ${C}`} transform="rotate(-90 320 320)" style={{ filter: `drop-shadow(0 0 ${10 + ok * 20}px rgba(98,240,182,0.6))` }} />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: 34, color: LILA }}>Pasos del grupo</span>
          <span style={{ fontFamily: 'Mona', fontWeight: 900, fontSize: 104, color: TXT, letterSpacing: -2, fontVariantNumeric: 'tabular-nums' }}>{miles(total)}</span>
          <span style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: 30, color: 'rgba(240,235,250,0.55)' }}>meta 300.000</span>
        </div>
      </div>
      {AMIGOS.map((l, k) => {
        const a = -Math.PI / 2 + ((k + 0.5) / AMIGOS.length) * Math.PI * 2;
        const s = sp(f - GRUPO - 4 - k * 4, 10, 0.45);
        const r = 370;
        return (
          <div key={k} style={{ position: 'absolute', left: 540 + Math.cos(a) * r - 52, top: 960 + Math.sin(a) * r - 52, width: 104, height: 104, borderRadius: 999, background: k === 2 ? MENTA : ['#C9ADF5', '#62F0B6', '#62F0B6', '#C9ADF5', '#F2985C', '#C9ADF5'][k], display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${s})`, boxShadow: '0 0 0 6px rgba(22,16,31,0.9)' }}>
            <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 48, color: '#140d22' }}>{l}</span>
          </div>
        );
      })}
      {ok > 0 && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1420, display: 'flex', justifyContent: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 34px', borderRadius: 999, background: MENTA, transform: `scale(${ok})`, boxShadow: '0 0 40px rgba(98,240,182,0.45)' }}>
            <svg width={40} height={32} viewBox="0 0 60 46">
              <path d="M5 24 L22 40 L55 6" stroke="#140d22" strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 44, color: '#140d22' }}>¡Lo lograron juntos!</span>
          </div>
        </div>
      )}
    </div>
  );
};

export const Podio15 = ({ audio = true }: { audio?: boolean }) => {
  const f = useCurrentFrame();
  const baja = tw(f, FIN, FIN + 16, 0, 1, E_IO);
  const golpe = f >= GOLPE ? Math.exp(-(f - GOLPE) / 8) : 0;
  const sale = tw(f, GRUPO - 6, GRUPO + 8, 0, 1, E_IN);
  const flash = f >= SW2 ? Math.exp(-(f - SW2) / 6) : 0;
  const logo = sp(f - (FIN + 6), 11, 0.6);
  return (
    <AbsoluteFill style={{ background: FONDO, overflow: 'hidden' }}>
      {audio && <Audio src={S('mezcla-podio.wav')} />}
      <AbsoluteFill style={{ background: `radial-gradient(70% 40% at 50% ${48 - baja * 18}%, rgba(91,49,163,${0.36 + golpe * 0.35 + flash * 0.3}) 0%, rgba(32,10,82,0.2) 50%, rgba(22,16,31,0) 78%)` }} />
      {/* textos */}
      <Titular f={f} en={4} sale={AH - 4} top={200} size={76}>
        Tu amigo dice que
        <br />
        camina más que tú.
      </Titular>
      <Titular f={f} en={AH} sale={SW1 - 4} top={220} size={110} color={MENTA}>
        ¿Ah, sí?
      </Titular>
      <Titular f={f} en={SW1} sale={SW2 - 4} top={220} size={96}>
        Paso a paso…
      </Titular>
      <Titular f={f} en={SW2 + 2} sale={GRUPO - 6} top={200} size={88}>
        Gana la semana.
      </Titular>
      {f >= SW2 + 8 && f < GRUPO && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 320, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 700, fontSize: 40, color: LILA, opacity: sp(f - SW2 - 8, 14, 0.5) * (1 - sale) }}>Ranking semanal entre amigos</div>
      )}
      <Titular f={f} en={GRUPO + 2} sale={META_G - 4} top={200} size={88}>
        Arma tu <span style={{ color: MENTA }}>grupo</span>
      </Titular>
      <Titular f={f} en={META_G} sale={FIN - 2} top={200} size={88}>
        Caminen <span style={{ color: MENTA }}>juntos</span>
      </Titular>
      {/* el amigo presume */}
      {f >= 40 && f < AH + 4 && (
        <div style={{ position: 'absolute', left: 120, top: 640, transformOrigin: '90% 100%', transform: `scale(${sp(f - 40, 10, 0.5) * (1 - tw(f, AH - 4, AH + 4, 0, 1, E_IN))}) rotate(${-3 + Math.sin(f / 9) * 1.5}deg)` }}>
          <div style={{ padding: '22px 34px', borderRadius: 34, background: TXT, fontFamily: 'Jakarta', fontWeight: 800, fontSize: 44, color: '#140d22', whiteSpace: 'nowrap', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }}>Yo camino más</div>
          <div style={{ position: 'absolute', right: 40, bottom: -22, width: 0, height: 0, borderLeft: '16px solid transparent', borderRight: '16px solid transparent', borderTop: `26px solid ${TXT}`, transform: 'skewX(-30deg)' }} />
        </div>
      )}
      {/* podio */}
      {f < GRUPO + 10 && (
        <div style={{ position: 'absolute', inset: 0, transform: `translateY(${sale * 900}px)`, opacity: 1 - sale }}>
          <Podio f={f} />
        </div>
      )}
      {/* grupo */}
      {f >= GRUPO && f < FIN + 16 && (
        <div style={{ position: 'absolute', inset: 0, transform: `translateY(${baja * 1600}px)`, opacity: 1 - tw(f, FIN + 6, FIN + 16, 0, 1) }}>
          <Grupo f={f} />
        </div>
      )}
      {flash > 0 && <AbsoluteFill style={{ background: `rgba(247,201,72,${flash * 0.12})` }} />}
      {/* cierre */}
      {f >= FIN + 4 && (
        <>
          <div style={{ position: 'absolute', left: 540 - 130, top: 330, width: 260, height: 260, borderRadius: 999, overflow: 'hidden', transform: `scale(${logo * (1 + golpe * 0.08)})`, boxShadow: '0 0 0 2px rgba(255,255,255,0.1), 0 30px 70px rgba(0,0,0,0.5)' }}>
            <Img src={S('logo-solo-morado.png')} style={{ width: '100%', height: '100%' }} />
          </div>
          <Titular f={f} en={FIN + 10} top={650} size={96}>
            Cada paso cuenta
          </Titular>
          <Titular f={f} en={FIN + 16} top={760} size={84} color={MENTA}>
            Camina y gana
          </Titular>
          <Tiendas f={f} en={FIN + 24} top={920} />
          <Baifo pose="3d-festeja.png" cx={540} base={1520} alto={interpolate(sp(f - (FIN + 20), 10, 0.5), [0, 1], [0, 420], cl)} style={{ transform: `translateY(${-Math.abs(Math.sin(((f - FIN) / (BT_P * 2)) * Math.PI)) * 40}px)` }} />
        </>
      )}
      {golpe > 0 && <AbsoluteFill style={{ background: `rgba(98,240,182,${golpe * 0.15})` }} />}
    </AbsoluteFill>
  );
};

export const PortadaPodio = () => <Podio15 audio={false} />;
