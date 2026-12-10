import { AbsoluteFill, Audio, useCurrentFrame } from 'remotion';
import { Baifo, Cierre, E_IN, E_IO, E_OUT, FONDO, LILA, MENTA, S, Telefono, Titular, sp, tw } from './kit15';

// Reel 12 «Tarjeta» (15 s): la tarjeta de sellos de cartón de toda la vida, perforada 7 veces,
// pasa a la app: pantalla real de Tarjetas de fidelidad (7 de 10). Cada canje suma un sello en cualquier local
// y con 10 se elige un premio gratis. Música: Mixkit 6 desde 1,53 s (99,4 BPM; un tiempo = 18,11 cuadros).
export const DUR_TARJETA = 450;
export const BT_TA = 18.11;
export const B = (k: number) => Math.round(BT_TA * k);
export const PERFORA = [2, 3, 4, 5, 6, 7, 8].map(B);
export const APP = B(9);
export const SUMA = B(13);
export const DIEZ = B(16);
export const FIN = B(19);
export const GOLPE = B(24);

const CX = 540;
const CY = 900;
const TW = 900;
const TH = 540;
const hueco = (i: number) => ({ x: CX - TW / 2 + 130 + (i % 5) * 160, y: CY - TH / 2 + 250 + Math.floor(i / 5) * 165 });

const Carton = ({ f }: { f: number }) => (
  <div style={{ position: 'absolute', left: CX - TW / 2, top: CY - TH / 2, width: TW, height: TH, borderRadius: 34, background: 'linear-gradient(160deg,#F6F0E4,#E9DFCC)', boxShadow: '0 50px 100px rgba(0,0,0,0.55), inset 0 0 0 10px rgba(91,49,163,0.12)' }}>
    <div style={{ position: 'absolute', left: 60, top: 54, fontFamily: 'Mona', fontWeight: 900, fontSize: 58, color: '#3E2178', letterSpacing: 1 }}>TARJETA DE SELLOS</div>
    <div style={{ position: 'absolute', left: 62, top: 128, fontFamily: 'Jakarta', fontWeight: 700, fontSize: 30, color: 'rgba(62,33,120,0.65)' }}>Junta 10 y llévate un premio</div>
    {Array.from({ length: 10 }).map((_, i) => {
      const { x, y } = hueco(i);
      const hecho = i < 7 && f >= PERFORA[i];
      return (
        <div key={i} style={{ position: 'absolute', left: x - (CX - TW / 2) - 56, top: y - (CY - TH / 2) - 56, width: 112, height: 112, borderRadius: 99, border: hecho ? 'none' : '4px dashed rgba(62,33,120,0.35)', boxSizing: 'border-box', background: hecho ? FONDO : 'transparent', boxShadow: hecho ? 'inset 0 8px 14px rgba(0,0,0,0.7)' : undefined, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Mona', fontWeight: 800, fontSize: 40, color: 'rgba(62,33,120,0.35)' }}>
          {hecho ? '' : i + 1}
        </div>
      );
    })}
  </div>
);

// perforadora que baja sobre cada casilla
const Perforadora = ({ f }: { f: number }) => {
  let x = CX + 520;
  let y = CY - 600;
  let golpe = 0;
  PERFORA.forEach((t, i) => {
    const h = hueco(i);
    const prev = i === 0 ? { x: CX + 520, y: CY - 600 } : hueco(i - 1);
    if (f >= t - 10) {
      const p = tw(f, t - 10, t - 2, 0, 1, E_IO);
      x = prev.x + (h.x - prev.x) * p;
      y = prev.y + (h.y - prev.y) * p;
    }
    if (f >= t - 2 && f < t + 6) golpe = f < t ? tw(f, t - 2, t, 0, 1, E_IN) : tw(f, t, t + 6, 1, 0, E_OUT);
  });
  const sale = tw(f, APP - 8, APP + 4, 0, 1, E_IN);
  const alza = 70 - golpe * 70;
  return (
    <div style={{ position: 'absolute', left: x - 70 + sale * 600, top: y - 300 - alza - sale * 900, width: 140, height: 300, filter: 'drop-shadow(0 30px 30px rgba(0,0,0,0.5))' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 140, height: 150, borderRadius: 26, background: 'linear-gradient(90deg,#6B31B8,#9A6BE0 45%,#5B31A3)' }} />
      <div style={{ position: 'absolute', left: 30, top: 140, width: 80, height: 120, background: 'linear-gradient(90deg,#7E7A8C,#E4E0EC 45%,#8A8598)' }} />
      <div style={{ position: 'absolute', left: 22, top: 252, width: 96, height: 48, borderRadius: '0 0 48px 48px', background: 'linear-gradient(90deg,#6E6A7C,#CFCADB 45%,#77728A)' }} />
    </div>
  );
};

// circulitos de cartón que caen de cada hueco
const Puntitos = ({ f }: { f: number }) => (
  <>
    {PERFORA.map((t, i) => {
      if (f < t || f > t + 30) return null;
      const h = hueco(i);
      const p = (f - t) / 30;
      return <div key={i} style={{ position: 'absolute', left: h.x - 40 + (i % 2 ? 1 : -1) * p * 120, top: h.y - 40 + p * p * 900, width: 80, height: 80, borderRadius: 99, background: '#EFE6D4', transform: `rotateX(${p * 400}deg)`, opacity: 1 - p }} />;
    })}
  </>
);

export const Tarjeta15 = ({ audio = true }: { audio?: boolean }) => {
  const f = useCurrentFrame();
  const entra = sp(f, 14, 0.7);
  const baja = tw(f, FIN, FIN + 16, 0, 1, E_IO);
  const sale = tw(f, APP - 4, APP + 12, 0, 1, E_IN);
  const tel = sp(f - APP, 13, 0.7);
  const temblor = PERFORA.reduce((a, t) => a + (f >= t ? Math.exp(-(f - t) / 3) * 6 * Math.sin((f - t) * 2.4) : 0), 0);
  return (
    <AbsoluteFill style={{ background: FONDO, overflow: 'hidden' }}>
      {audio && <Audio src={S('mezcla-tarjeta.wav')} />}
      <AbsoluteFill style={{ background: `radial-gradient(70% 42% at 50% ${48 - baja * 20}%, rgba(91,49,163,0.38) 0%, rgba(32,10,82,0.2) 50%, rgba(22,16,31,0) 78%)` }} />
      {/* textos */}
      <Titular f={f} en={2} sale={APP - 4} top={200} size={74}>
        ¿Te acuerdas de las
        <br />
        tarjetas de sellos?
      </Titular>
      <Titular f={f} en={APP} sale={SUMA - 4} top={170} size={84}>
        Ahora viven en <span style={{ color: MENTA }}>Camina</span>
      </Titular>
      <Titular f={f} en={SUMA} sale={DIEZ - 4} top={150} size={66}>
        Cada canje suma un sello,
        <br />
        <span style={{ color: MENTA }}>en cualquier local</span>
      </Titular>
      <Titular f={f} en={DIEZ} sale={FIN - 2} top={150} size={66}>
        Con 10 sellos eliges
        <br />
        <span style={{ color: MENTA }}>un premio gratis</span>
      </Titular>
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${baja * 1700}px)`, opacity: 1 - tw(f, FIN + 6, FIN + 16, 0, 1) }}>
        {f < APP + 14 && (
          <div style={{ position: 'absolute', inset: 0, transform: `translateY(${(1 - entra) * 1400 + temblor}px) rotate(${-3 + sale * -20}deg) translateX(${-sale * 1300}px)` }}>
            <Carton f={f} />
            <Puntitos f={f} />
          </div>
        )}
        {f < APP + 6 && <Perforadora f={f} />}
        {f < APP && <Baifo pose={f < PERFORA[4] ? '3d-confundido.png' : '3d-saluda.png'} cx={830} base={1700 + sale * 600} alto={320} style={{ transform: `scale(${Math.min(1, sp(f - 10, 12, 0.6) * 1.2)}) rotate(${Math.sin(f / 8) * 3}deg)` }} />}
        {f >= APP - 2 && (
          <Telefono f={f} cx={540} top={340 + (1 - tel) * 1500 - tw(f, SUMA, DIEZ, 0, 40, E_IO)} ancho={640} capas={[{ src: 'tarjetas.jpg', en: 0 }]} style={{ transform: `rotate(${(1 - tel) * 6}deg)` }} />
        )}
      </div>
      <Cierre f={f} fin={FIN} golpe={GOLPE} bt={BT_TA * 2} />
      {/* contador de sellos */}
      {f < APP && f >= PERFORA[0] && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1240, textAlign: 'center', fontFamily: 'Mona', fontWeight: 900, fontSize: 60, color: LILA, opacity: 1 - sale }}>
          {PERFORA.filter((t) => f >= t).length} de 10
        </div>
      )}
    </AbsoluteFill>
  );
};
