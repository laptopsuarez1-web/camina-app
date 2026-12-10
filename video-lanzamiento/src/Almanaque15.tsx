import { AbsoluteFill, Audio, Img, interpolate, useCurrentFrame } from 'remotion';
import { Baifo, E_IN, E_IO, E_OUT, FONDO, LILA, MENTA, S, Tiendas, Titular, TXT, cl, miles, sp, tw } from './kit15';

// Reel 05 «Almanaque» (15 s): la racha. Un almanaque de hojas que se arrancan, solo días de la semana (sin fechas).
// Lunes con Baifo triste → cada día se cuentan los pasos, cae el sello y se arranca la hoja → «¿Domingo? También cuenta.»
// → 7 días seguidos con 5.000 pasos = +5 Puntos → cierre «Cada paso cuenta», «Camina y gana», tiendas.
// Música: Mixkit 853 desde 0 s (99,38 BPM; un tiempo = 18,11 cuadros desde 6,3).
export const DUR_ALMANAQUE = 450;
export const BT_A = 18.11;
export const b = (k: number) => Math.round(6.3 + BT_A * k);

export const DIAS = ['LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO', 'DOMINGO'];
export const LETRAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
export const PASOS = [5320, 6840, 7105, 5610, 8432, 9870, 5012];
// sello de cada día y hoja que se arranca
export const SELLO = [b(3), b(5), b(7), b(9), b(11), b(13), b(16)];
export const ARRANCA = [b(4), b(6), b(8), b(10), b(12), b(14)];
export const CUENTA = [b(2), ARRANCA[0] + 3, ARRANCA[1] + 3, ARRANCA[2] + 3, ARRANCA[3] + 3, ARRANCA[4] + 3, ARRANCA[5] + 4];
export const PREMIO = b(17);
export const FIN = b(19);
export const GOLPE = b(23);

const X0 = 170;
const W = 740;
const Y0 = 470; // arriba de las hojas
const H = 700;

const cuenta = (f: number, i: number) => {
  const a = CUENTA[i];
  const z = SELLO[i] - 2;
  if (f <= a) return 0;
  if (i < 6) return PASOS[i] * tw(f, a, z, 0, 1, E_OUT);
  // domingo: sube rápido hasta 4.800 y después se arrastra hasta pasar los 5.000 justo en el sello
  const m = a + 10;
  if (f < m) return 4800 * tw(f, a, m, 0, 1, E_OUT);
  return 4800 + (PASOS[6] - 4800) * tw(f, m, z, 0, 1, E_IN);
};

const Llama = ({ size, color, glow = 0 }: { size: number; color: string; glow?: number }) => (
  <svg width={size} height={size * 1.2} viewBox="0 0 50 60" style={{ overflow: 'visible', filter: glow ? `drop-shadow(0 0 ${glow}px ${color})` : undefined }}>
    <path d="M25 2 C29 14 44 22 44 38 C44 50 35 58 25 58 C15 58 6 50 6 38 C6 29 11 24 15 19 C16 26 19 29 22 30 C20 20 21 10 25 2 Z" fill={color} />
    <path d="M25 30 C28 37 34 40 34 47 C34 53 30 56 25 56 C20 56 16 53 16 47 C16 42 19 40 21 37 C22 41 24 42 25 42 C24 38 24 34 25 30 Z" fill="rgba(20,13,34,0.35)" />
  </svg>
);

const Sello = ({ f, en, grande = false }: { f: number; en: number; grande?: boolean }) => {
  if (f < en) return null;
  const s = sp(f - en, 13, 0.45);
  const sc = interpolate(s, [0, 1], [grande ? 2.2 : 1.8, 1]);
  const d = grande ? 236 : 210;
  return (
    <div
      style={{
        position: 'absolute',
        left: W - d - 26,
        top: H - d - 34,
        width: d,
        height: d,
        borderRadius: 999,
        border: `10px solid ${MENTA}`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: MENTA,
        opacity: Math.min(1, s * 3) * 0.95,
        transform: `rotate(-14deg) scale(${sc})`,
        boxShadow: `0 0 30px rgba(98,240,182,0.35), inset 0 0 0 6px rgba(98,240,182,0.18)`,
        background: 'rgba(98,240,182,0.06)',
      }}
    >
      <svg width={d * 0.42} height={d * 0.32} viewBox="0 0 60 46">
        <path d="M5 24 L22 40 L55 6" stroke={MENTA} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: d * 0.13, letterSpacing: 2, marginTop: 6 }}>META</span>
    </div>
  );
};

// borde de arriba picado (se ve cuando la hoja cae)
const PICADO = (() => {
  const pts: string[] = [];
  const n = 37;
  for (let i = 0; i <= n; i++) pts.push(`${((i / n) * 100).toFixed(2)}% ${i % 2 ? 0 : 14}px`);
  return `polygon(${pts.join(',')}, 100% 100%, 0% 100%)`;
})();

const Hoja = ({ f, i }: { f: number; i: number }) => {
  const n = cuenta(f, i);
  const sellada = f >= SELLO[i];
  const largo = DIAS[i].length;
  const size = Math.min(190, 1180 / largo);
  const barra = Math.min(1, n / 5000);
  const late = sellada ? 1 + 0.06 * Math.exp(-(f - SELLO[i]) / 5) : 1;
  return (
    <div style={{ position: 'absolute', inset: 0, clipPath: PICADO, borderRadius: '0 0 36px 36px', background: 'linear-gradient(175deg,#2A1F40 0%,#221933 45%,#1B1429 100%)', boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.06)' }}>
      {/* banda de arriba */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 120, background: 'linear-gradient(180deg,#6A3DBA,#5B31A3)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 44px 0' }}>
        <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 38, color: 'rgba(255,255,255,0.88)', letterSpacing: 3 }}>DÍA {i + 1}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, transform: `scale(${late})` }}>
          <Llama size={40} color={sellada ? MENTA : 'rgba(255,255,255,0.35)'} glow={sellada ? 10 : 0} />
          <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 38, color: sellada ? MENTA : 'rgba(255,255,255,0.5)' }}>{sellada ? i + 1 : i}</span>
        </div>
      </div>
      {/* día de la semana */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 170, textAlign: 'center', fontFamily: 'Mona', fontWeight: 900, fontSize: size, fontVariationSettings: "'wdth' 82", letterSpacing: -2, color: TXT, lineHeight: 1 }}>{DIAS[i]}</div>
      {/* pasos */}
      <div style={{ position: 'absolute', left: 56, top: 400, display: 'flex', alignItems: 'baseline', gap: 16 }}>
        <span style={{ fontFamily: 'Mona', fontWeight: 900, fontSize: 100, color: MENTA, letterSpacing: -2, fontVariantNumeric: 'tabular-nums' }}>{miles(n)}</span>
        <span style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: 40, color: LILA }}>pasos</span>
      </div>
      {/* barra hacia la meta de 5.000 */}
      <div style={{ position: 'absolute', left: 56, top: 560, width: 330, height: 18, borderRadius: 99, background: 'rgba(255,255,255,0.08)' }}>
        <div style={{ width: `${barra * 100}%`, height: '100%', borderRadius: 99, background: MENTA, boxShadow: barra >= 1 ? '0 0 16px rgba(98,240,182,0.7)' : undefined }} />
      </div>
      <div style={{ position: 'absolute', left: 56, top: 596, fontFamily: 'Jakarta', fontWeight: 700, fontSize: 30, color: 'rgba(240,235,250,0.55)' }}>meta 5.000</div>
      <Sello f={f} en={SELLO[i]} grande={i === 6} />
    </div>
  );
};

const Almanaque = ({ f }: { f: number }) => {
  const sacudon = SELLO.reduce((acc, t, i) => acc + (f >= t ? Math.exp(-(f - t) / 3) * (i === 6 ? 16 : 7) * Math.sin((f - t) * 2.2) : 0), 0);
  // la hoja visible es la primera que todavía no se arrancó; la que cae se dibuja encima
  const actual = ARRANCA.filter((t) => f >= t).length;
  const cayendo = ARRANCA.map((t, i) => ({ t, i })).filter(({ t }) => f >= t && f < t + 22);
  const quedan = 6 - actual;
  return (
    <div style={{ position: 'absolute', left: X0, top: Y0, width: W, height: H, transform: `translateY(${sacudon}px)` }}>
      {/* grosor del taco */}
      {Array.from({ length: Math.min(4, quedan + 1) }).map((_, k) => (
        <div key={k} style={{ position: 'absolute', left: 6 + k * 3, right: 6 + k * 3, top: 20, height: H + 8 + k * 8, borderRadius: '0 0 36px 36px', background: k % 2 ? '#130E1D' : '#2A2038', boxShadow: '0 30px 60px rgba(0,0,0,0.4)', zIndex: -k - 1 }} />
      ))}
      <Hoja f={f} i={actual} />
      {cayendo.map(({ t, i }) => {
        const p = tw(f, t, t + 22, 0, 1, E_IN);
        const tira = tw(f, t - 3, t + 2, 0, 1, E_IO); // tirón hacia abajo antes de soltarse
        const dir = i % 2 ? -1 : 1;
        return (
          <div key={i} style={{ position: 'absolute', inset: 0, transformOrigin: `${dir > 0 ? 10 : 90}% 0%`, transform: `perspective(1400px) translate(${dir * p * 320}px, ${tira * 26 + p * p * 1500}px) rotateX(${-p * 35}deg) rotate(${dir * (tira * 4 + p * 30)}deg)`, opacity: 1 - tw(f, t + 14, t + 22, 0, 1), filter: `drop-shadow(0 30px 40px rgba(0,0,0,${0.5 * p}))` }}>
            <Hoja f={f} i={i} />
          </div>
        );
      })}
      {/* tira de arriba con los anillos */}
      <div style={{ position: 'absolute', left: -14, right: -14, top: -40, height: 70, borderRadius: 22, background: 'linear-gradient(180deg,#3A2C52,#241A36)', boxShadow: '0 12px 24px rgba(0,0,0,0.45), inset 0 2px 0 rgba(255,255,255,0.12)' }}>
        {[0.25, 0.75].map((x) => (
          <div key={x} style={{ position: 'absolute', left: `${x * 100}%`, top: -26, width: 34, height: 64, marginLeft: -17, borderRadius: 20, border: '7px solid #9C8FB8', borderBottomColor: 'transparent', boxShadow: '0 4px 8px rgba(0,0,0,0.4)' }} />
        ))}
      </div>
    </div>
  );
};

const Semana = ({ f }: { f: number }) => {
  const entra = sp(f - 20, 14, 0.6);
  const todos = f >= SELLO[6] ? Math.exp(-(f - SELLO[6]) / 10) : 0;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1250, display: 'flex', justifyContent: 'center', gap: 18, opacity: entra, transform: `translateY(${(1 - entra) * 40}px)` }}>
      {LETRAS.map((l, i) => {
        const on = f >= SELLO[i];
        const s = on ? sp(f - SELLO[i], 9, 0.4) : 0;
        return (
          <div key={i} style={{ width: 84, height: 84, borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: on ? MENTA : 'rgba(255,255,255,0.06)', boxShadow: on ? `0 0 ${16 + todos * 30}px rgba(98,240,182,${0.45 + todos * 0.4})` : 'inset 0 0 0 3px rgba(255,255,255,0.14)', transform: `scale(${on ? interpolate(s, [0, 1], [1.5, 1]) * (1 + todos * 0.12 * Math.sin(i * 0.9 + f * 0.5)) : 1})` }}>
            <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 38, color: on ? '#140d22' : 'rgba(240,235,250,0.6)' }}>{l}</span>
          </div>
        );
      })}
    </div>
  );
};

const Monedas = ({ f, en }: { f: number; en: number }) => {
  if (f < en) return null;
  return (
    <>
      {Array.from({ length: 9 }).map((_, k) => {
        const a = (k / 9) * Math.PI * 2 + 0.3;
        const p = tw(f, en, en + 26, 0, 1, E_OUT);
        const r = 200 + 330 * p;
        const o = 1 - tw(f, en + 14, en + 28, 0, 1);
        return <Img key={k} src={S('moneda.png')} style={{ position: 'absolute', left: 540 + Math.cos(a) * r - 40, top: 820 + Math.sin(a) * r * 0.8 - 40, width: 80, height: 80, opacity: o, transform: `rotate(${k * 40 + f * 6}deg)` }} />;
      })}
    </>
  );
};

export const Almanaque15 = ({ audio = true }: { audio?: boolean }) => {
  const f = useCurrentFrame();
  const entra = sp(f, 14, 0.7);
  const baja = tw(f, FIN, FIN + 16, 0, 1, E_IO);
  const golpe = f >= GOLPE ? Math.exp(-(f - GOLPE) / 8) : 0;
  const premio = f >= PREMIO ? sp(f - PREMIO, 11, 0.5) : 0;
  const oscuro = tw(f, PREMIO - 2, PREMIO + 6, 0, 0.92) * (1 - tw(f, FIN, FIN + 10, 0, 1));
  const logo = sp(f - (FIN + 6), 11, 0.6);
  // Baifo abajo: triste el lunes, camina toda la semana, confundido el domingo, festeja con el sello
  const pose = f < ARRANCA[0] ? '3d-triste.png' : f < ARRANCA[5] ? '3d-camina.png' : f < SELLO[6] ? '3d-confundido.png' : '3d-festeja.png';
  const cambio = f < ARRANCA[0] ? 8 : f < ARRANCA[5] ? ARRANCA[0] : f < SELLO[6] ? ARRANCA[5] : SELLO[6];
  const pop = sp(f - cambio, 10, 0.5);
  const paso = pose === '3d-camina.png' ? Math.abs(Math.sin(((f - cambio) / BT_A) * Math.PI)) : 0;
  const salto = pose === '3d-festeja.png' ? Math.abs(Math.sin(((f - cambio) / BT_A) * Math.PI)) : 0;
  const altoB = pose === '3d-triste.png' ? 330 : 360;
  return (
    <AbsoluteFill style={{ background: FONDO, overflow: 'hidden' }}>
      {audio && <Audio src={S('mezcla-almanaque.wav')} />}
      <AbsoluteFill style={{ background: `radial-gradient(70% 42% at 50% ${42 - baja * 14}%, rgba(91,49,163,${0.36 + golpe * 0.35}) 0%, rgba(32,10,82,0.2) 50%, rgba(22,16,31,0) 78%)` }} />
      {/* textos */}
      <Titular f={f} en={4} sale={ARRANCA[0] - 4} top={190} size={92}>
        Lunes.
        <br />
        <span style={{ color: LILA }}>Otra vez.</span>
      </Titular>
      <Titular f={f} en={ARRANCA[0] + 2} sale={ARRANCA[3] - 4} top={230} size={80}>
        Camina cada día
      </Titular>
      <Titular f={f} en={ARRANCA[3] + 2} sale={ARRANCA[5] - 4} top={230} size={80}>
        y suma tu <span style={{ color: MENTA }}>racha</span>
      </Titular>
      <Titular f={f} en={ARRANCA[5] + 2} sale={PREMIO - 4} top={190} size={84}>
        ¿Domingo?
        <br />
        <span style={{ color: MENTA }}>También cuenta.</span>
      </Titular>
      {/* almanaque + semana */}
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${(1 - entra) * 600 + baja * 1500}px)`, opacity: 1 - tw(f, FIN + 6, FIN + 16, 0, 1), filter: `blur(${tw(f, PREMIO - 2, PREMIO + 8, 0, 8) * (1 - tw(f, FIN, FIN + 8, 0, 1))}px)` }}>
        <Almanaque f={f} />
        <Semana f={f} />
        <Baifo pose={pose} cx={540} base={1740} alto={altoB} style={{ transform: `translateY(${-paso * 22 - salto * 50}px) rotate(${pose === '3d-camina.png' ? Math.sin(((f - cambio) / BT_A) * Math.PI) * 4 : pose === '3d-confundido.png' ? Math.sin(f / 7) * 4 : 0}deg) scale(${0.86 + 0.14 * pop})`, opacity: Math.min(1, sp(f - 8, 12, 0.6) * 1.5) }} />
      </div>
      {/* +5 Puntos */}
      {oscuro > 0 && <AbsoluteFill style={{ background: `rgba(14,9,22,${oscuro})` }} />}
      {f >= PREMIO && f < FIN + 12 && (
        <div style={{ position: 'absolute', inset: 0, opacity: 1 - tw(f, FIN, FIN + 10, 0, 1) }}>
          <Monedas f={f} en={PREMIO} />
          <Img src={S('moneda.png')} style={{ position: 'absolute', left: 540 - 130, top: 560, width: 260, height: 260, transform: `scale(${premio}) rotateY(${(1 - premio) * 360}deg)`, filter: 'drop-shadow(0 0 40px rgba(98,240,182,0.6))' }} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: 860, textAlign: 'center', fontFamily: 'Mona', fontWeight: 900, fontSize: 168, letterSpacing: -3, color: MENTA, transform: `scale(${premio})`, textShadow: '0 0 40px rgba(98,240,182,0.45)' }}>+5 Puntos</div>
          <Titular f={f} en={PREMIO + 6} top={1080} size={54} color={TXT} peso={700}>
            7 días seguidos
            <br />
            con 5.000 pasos
          </Titular>
        </div>
      )}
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
          <Baifo pose="3d-festeja.png" cx={540} base={1520} alto={interpolate(sp(f - (FIN + 20), 10, 0.5), [0, 1], [0, 420], cl)} style={{ transform: `translateY(${-Math.abs(Math.sin(((f - FIN) / BT_A) * Math.PI)) * 40}px)` }} />
        </>
      )}
      {golpe > 0 && <AbsoluteFill style={{ background: `rgba(98,240,182,${golpe * 0.15})` }} />}
    </AbsoluteFill>
  );
};

export const PortadaAlmanaque = () => <Almanaque15 audio={false} />;
