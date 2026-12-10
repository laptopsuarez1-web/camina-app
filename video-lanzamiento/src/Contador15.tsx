import type { CSSProperties } from 'react';
import { AbsoluteFill, Audio, Img, interpolate, useCurrentFrame } from 'remotion';
import { Baifo, E_IO, E_OUT, FONDO, LILA, MENTA, S, Tiendas, Titular, cl, miles, sp, tw } from './kit15';

// Reel 07 «Contador» (15 s): no hace falta contar los pasos. Un contador manual de mano hace clic, clic, clic…
// «¿Vas a contar tus pasos así?» → «Te faltan 7.986.» (Baifo triste) → en el golpe de la música el contador sale volando
// → «Tranquilo.» → pantalla real de Inicio (aro de pasos) → «Camina los cuenta por ti.» → Actividad real («tu semana»)
// → «Tú solo camina.» → cierre «Cada paso cuenta», «Camina y gana», tiendas.
// Música: Mixkit 1140 «Dirty Thinkin'» desde 2,78 s; el bajo entra en el cuadro 120 (un tiempo = 15,325 cuadros).
export const DUR_CONTADOR = 450;
export const BT_C = 15.325;
export const DROP = 120;
export const K = (k: number) => Math.round(DROP + BT_C * k);
// clics: negras, después corcheas, después semicorcheas (se apura)
export const CLICS = [1, 2, 3, 4, 4.5, 5, 5.5, 6, 6.25, 6.5, 6.75, 7, 7.25, 7.5].map((k) => Math.round(0.3 + BT_C * k));
export const FALTAN = 8000 - CLICS.length;
export const QUEJA = CLICS[7] - 2;
export const CAMBIO = K(8);
export const SOLO = K(12);
export const FIN = K(14);
export const GOLPE = K(19);

const CX = 540;
const CY = 880;
const R = 290;
const CW = 92; // ancho de cada rueda
const CH = 128;

const valor = (f: number) => CLICS.reduce((a, c) => a + tw(f, c, c + 5, 0, 1, E_OUT), 0);

const Rueda = ({ v, p }: { v: number; p: number }) => {
  const n = Math.floor(v + 1e-6);
  const frac = v - n;
  const pot = 10 ** p;
  const lower = n % pot;
  let d = Math.floor(n / pot);
  if (p === 0) d = n + frac;
  else if (lower === pot - 1) d += frac;
  const y = -(d % 10) * CH;
  return (
    <div style={{ width: CW, height: CH, overflow: 'hidden', borderRadius: 10, background: 'linear-gradient(180deg,#05030a 0%,#1d1628 18%,#2a2238 50%,#1d1628 82%,#05030a 100%)', boxShadow: 'inset 0 0 0 2px rgba(0,0,0,0.6)' }}>
      <div style={{ transform: `translateY(${y}px)` }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((x, i) => (
          <div key={i} style={{ height: CH, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Mona', fontWeight: 800, fontSize: 104, color: '#F4F1FA', fontVariationSettings: "'wdth' 80" }}>
            {x}
          </div>
        ))}
      </div>
    </div>
  );
};

const Contador = ({ f }: { f: number }) => {
  const v = valor(f);
  const aprieta = CLICS.reduce((a, c) => Math.max(a, f >= c - 2 && f < c + 4 ? (f < c ? tw(f, c - 2, c, 0, 1) : tw(f, c, c + 4, 1, 0)) : 0), 0);
  return (
    <div style={{ position: 'absolute', left: CX - R, top: CY - R, width: R * 2, height: R * 2 }}>
      {/* aro para el dedo */}
      <div style={{ position: 'absolute', left: R * 2 - 70, top: R + 40, width: 190, height: 190, borderRadius: 999, border: '30px solid #8F8A9E', boxShadow: 'inset 0 4px 0 rgba(255,255,255,0.35), 0 10px 20px rgba(0,0,0,0.4)', zIndex: 0 }} />
      {/* botón */}
      <div style={{ position: 'absolute', left: R - 34, top: -86 + aprieta * 30, width: 68, height: 110, borderRadius: 10, background: 'linear-gradient(90deg,#6E6A7C,#D8D4E2 45%,#77728A)', zIndex: 0 }} />
      <div style={{ position: 'absolute', left: R - 90, top: -128 + aprieta * 30, width: 180, height: 60, borderRadius: 22, background: 'linear-gradient(180deg,#F2EFF8,#A9A4B8)', boxShadow: '0 8px 16px rgba(0,0,0,0.45), inset 0 -4px 0 rgba(0,0,0,0.15)' }} />
      {/* cuerpo cromado */}
      <div style={{ position: 'absolute', inset: 0, borderRadius: 999, background: 'radial-gradient(circle at 35% 28%, #FFFFFF 0%, #DCD8E6 18%, #A39EB4 48%, #6B6680 75%, #3C3850 100%)', boxShadow: '0 50px 90px rgba(0,0,0,0.55), inset 0 0 0 6px rgba(255,255,255,0.18)' }} />
      <div style={{ position: 'absolute', inset: 36, borderRadius: 999, background: 'radial-gradient(circle at 60% 70%, #CFCADB 0%, #9893AA 45%, #5E5973 100%)', boxShadow: 'inset 0 10px 20px rgba(0,0,0,0.35), inset 0 -6px 12px rgba(255,255,255,0.25)' }} />
      {/* ventana */}
      <div style={{ position: 'absolute', left: R - (CW * 4 + 3 * 10 + 40) / 2, top: R - CH / 2 - 20, padding: 20, display: 'flex', gap: 10, borderRadius: 24, background: '#120D1B', boxShadow: 'inset 0 6px 14px rgba(0,0,0,0.8), 0 2px 0 rgba(255,255,255,0.4)' }}>
        {[3, 2, 1, 0].map((p) => (
          <Rueda key={p} v={v} p={p} />
        ))}
        <div style={{ position: 'absolute', inset: 20, borderRadius: 10, background: 'linear-gradient(180deg,rgba(255,255,255,0.16),rgba(255,255,255,0) 40%)', pointerEvents: 'none' }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: R + CH / 2 + 34, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 30, letterSpacing: 6, color: 'rgba(30,24,44,0.55)' }}>PASOS</div>
    </div>
  );
};

const Tarjeta = ({ src, w, h, style }: { src: string; w: number; h: number; style?: CSSProperties }) => (
  <div style={{ position: 'absolute', left: CX - w / 2, top: 930 - h / 2, width: w, height: h, borderRadius: 48, overflow: 'hidden', boxShadow: '0 50px 100px rgba(0,0,0,0.6), 0 0 0 2px rgba(255,255,255,0.08)', ...style }}>
    <Img src={S(src)} style={{ width: '100%', height: '100%' }} />
  </div>
);

export const Contador15 = ({ audio = true }: { audio?: boolean }) => {
  const f = useCurrentFrame();
  const entra = sp(f, 14, 0.7);
  const vuela = tw(f, DROP - 2, DROP + 14, 0, 1, E_IO);
  const baja = tw(f, FIN, FIN + 16, 0, 1, E_IO);
  const golpe = f >= GOLPE ? Math.exp(-(f - GOLPE) / 8) : 0;
  const drop = f >= DROP ? Math.exp(-(f - DROP) / 7) : 0;
  const logo = sp(f - (FIN + 6), 11, 0.6);
  // tarjetas reales de la app
  const tInicio = sp(f - DROP - 2, 13, 0.7);
  const cambia = tw(f, CAMBIO - 6, CAMBIO + 10, 0, 1, E_IO);
  const tAct = sp(f - CAMBIO + 2, 13, 0.7);
  const flota = Math.sin(f / 22) * 8;
  // Baifo: confundido mirando el contador, triste con la cuenta, después camina por abajo
  const pose = f < QUEJA ? '3d-confundido.png' : f < DROP ? '3d-triste.png' : '3d-camina.png';
  const cambioPose = f < QUEJA ? 10 : f < DROP ? QUEJA : DROP;
  const pop = sp(f - cambioPose, 10, 0.5);
  const andando = pose === '3d-camina.png';
  const xCamina = interpolate(f, [DROP, FIN], [-120, 1200], cl);
  const paso = andando ? Math.abs(Math.sin(((f - DROP) / BT_C) * Math.PI)) : 0;
  return (
    <AbsoluteFill style={{ background: FONDO, overflow: 'hidden' }}>
      {audio && <Audio src={S('mezcla-contador.wav')} />}
      <AbsoluteFill style={{ background: `radial-gradient(70% 42% at 50% ${46 - baja * 18}%, rgba(91,49,163,${0.34 + golpe * 0.35 + drop * 0.4}) 0%, rgba(32,10,82,0.2) 50%, rgba(22,16,31,0) 78%)` }} />
      {/* textos */}
      <Titular f={f} en={2} sale={QUEJA - 2} top={190} size={80}>
        ¿Vas a contar
        <br />
        tus pasos así?
      </Titular>
      <Titular f={f} en={QUEJA + 2} sale={DROP - 4} top={200} size={80}>
        Te faltan <span style={{ color: LILA }}>{miles(FALTAN)}</span>
      </Titular>
      <Titular f={f} en={QUEJA + 6} sale={DROP - 4} top={300} size={46} color={LILA} peso={700}>
        para tu meta de hoy
      </Titular>
      <Titular f={f} en={DROP} sale={K(3) - 4} top={200} size={120} color={MENTA}>
        Tranquilo.
      </Titular>
      <Titular f={f} en={K(3)} sale={CAMBIO - 4} top={180} size={80}>
        Camina los cuenta
        <br />
        <span style={{ color: MENTA }}>por ti</span>
      </Titular>
      <Titular f={f} en={CAMBIO + 2} sale={SOLO - 4} top={180} size={80}>
        y te muestra
        <br />
        <span style={{ color: MENTA }}>tu semana</span>
      </Titular>
      <Titular f={f} en={SOLO} sale={FIN - 2} top={200} size={92}>
        Tú solo <span style={{ color: MENTA }}>camina.</span>
      </Titular>
      {/* contador manual */}
      {f < DROP + 20 && (
        <div style={{ position: 'absolute', inset: 0, transform: `translate(${vuela * 760}px, ${(1 - entra) * 700 - vuela * 1100}px) rotate(${vuela * 420}deg) scale(${1 - vuela * 0.4})`, transformOrigin: `${CX}px ${CY}px` }}>
          <Contador f={f} />
        </div>
      )}
      {/* pantallas reales */}
      {f >= DROP && f < FIN + 16 && (
        <div style={{ position: 'absolute', inset: 0, transform: `translateY(${baja * 1600}px)`, opacity: 1 - tw(f, FIN + 6, FIN + 16, 0, 1) }}>
          {cambia < 1 && (
            <Tarjeta src="inicio-aro.jpg" w={880} h={(880 * 970) / 1290} style={{ transform: `translate(${-cambia * 1100}px, ${(1 - tInicio) * 1300 + flota}px) rotate(${(1 - tInicio) * 8 - cambia * 10}deg) scale(${1 + tw(f, K(3), CAMBIO, 0, 0.05, E_IO)})` }} />
          )}
          {f >= CAMBIO - 6 && (
            <Tarjeta src="actividad-semana.jpg" w={880} h={(880 * 867) / 1170} style={{ transform: `translate(${(1 - tAct) * 1100}px, ${flota}px) rotate(${(1 - tAct) * 10}deg) scale(${1 + tw(f, CAMBIO + 10, FIN, 0, 0.05, E_IO)})` }} />
          )}
        </div>
      )}
      {/* Baifo */}
      {f < FIN + 10 && (
        <Baifo
          pose={pose}
          cx={andando ? xCamina : 820}
          base={andando ? 1760 : 1640}
          alto={andando ? 300 : 360}
          style={{ transform: `translateY(${-paso * 18 + baja * 600}px) rotate(${andando ? Math.sin(((f - DROP) / BT_C) * Math.PI) * 4 : pose === '3d-confundido.png' ? Math.sin(f / 7) * 4 : 0}deg) scale(${(0.86 + 0.14 * pop) * Math.min(1, sp(f - 10, 12, 0.6))})` }}
        />
      )}
      {drop > 0 && <AbsoluteFill style={{ background: `rgba(98,240,182,${drop * 0.12})` }} />}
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
          <Baifo pose="3d-festeja.png" cx={540} base={1520} alto={interpolate(sp(f - (FIN + 20), 10, 0.5), [0, 1], [0, 420], cl)} style={{ transform: `translateY(${-Math.abs(Math.sin(((f - FIN) / (BT_C * 2)) * Math.PI)) * 40}px)` }} />
        </>
      )}
      {golpe > 0 && <AbsoluteFill style={{ background: `rgba(98,240,182,${golpe * 0.15})` }} />}
    </AbsoluteFill>
  );
};

export const PortadaContador = () => <Contador15 audio={false} />;
