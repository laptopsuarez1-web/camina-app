import { AbsoluteFill, Audio, Img, interpolate, useCurrentFrame } from 'remotion';
import { Baifo, Cierre, E_IN, E_IO, FONDO, LILA, MENTA, S, Telefono, Titular, TXT, sp, tw } from './kit15';

// Reel 10 «Vitrina» (15 s): insignias de los locales (Visitante, Habitual, Fan) que caen en una vitrina de vidrio,
// después la pantalla real de Mis insignias y el Perfil. Música: Mixkit 849 desde 7,35 s; pausa de la canción en
// los cuadros 74-120 y golpe en el 120 (un tiempo = 15,325 cuadros).
export const DUR_VITRINA = 450;
export const BT_V = 15.325;
export const K = (k: number) => Math.round(120 + BT_V * k);
export const PAUSA = 74;
export const CAEN = [K(0), K(2), K(4)];
export const APP = K(6);
export const PERFIL = K(10);
export const FIN = K(14);
export const GOLPE = K(19);

const NIVELES = [
  { nombre: 'Visitante', logo: 'logos/mush.jpg', aro: LILA, pill: '#7B4FD0', texto: '#fff' },
  { nombre: 'Habitual', logo: 'logos/galera.jpg', aro: MENTA, pill: '#2A8C72', texto: '#fff' },
  { nombre: 'Fan', logo: 'logos/heybubble.jpg', aro: '#F7C948', pill: '#F7C948', texto: '#2A1C00' },
];
const VX = 110;
const VW = 860;
const VY = 520;
const VH = 900;
const ESTANTE = VY + 560; // donde se apoyan las insignias

const Insignia = ({ f, i }: { f: number; i: number }) => {
  const N = NIVELES[i];
  const t = CAEN[i];
  if (f < t - 10) return null;
  const cae = sp(f - (t - 10), 9, 0.55);
  const y = interpolate(cae, [0, 1], [-900, 0]);
  const cx = VX + VW / 2 + (i - 1) * 270;
  const brillo = i === 2 && f >= t ? 0.5 + 0.5 * Math.sin((f - t) / 5) : 0;
  return (
    <div style={{ position: 'absolute', left: cx - 110, top: ESTANTE - 270 + y, width: 220, height: 270, transform: `rotate(${(1 - cae) * (i - 1) * 30}deg)` }}>
      <div style={{ position: 'absolute', left: 10, top: 0, width: 200, height: 200, borderRadius: 999, padding: 12, boxSizing: 'border-box', background: N.aro, boxShadow: `0 0 ${20 + brillo * 40}px ${N.aro}88, 0 20px 30px rgba(0,0,0,0.5)` }}>
        <div style={{ width: '100%', height: '100%', borderRadius: 999, overflow: 'hidden', boxShadow: '0 0 0 5px #16101F' }}>
          <Img src={S(N.logo)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 178, display: 'flex', justifyContent: 'center' }}>
        <div style={{ padding: '6px 24px', borderRadius: 99, background: N.pill, color: N.texto, fontFamily: 'Jakarta', fontWeight: 800, fontSize: 32, boxShadow: '0 0 0 5px #16101F' }}>{N.nombre}</div>
      </div>
    </div>
  );
};

const Vitrina = ({ f }: { f: number }) => {
  const luz = tw(f, PAUSA, PAUSA + 8, 0.35, 1) * (f >= PAUSA && f < PAUSA + 14 ? (Math.floor((f - PAUSA) / 2) % 2 ? 0.6 : 1) : 1);
  return (
    <div style={{ position: 'absolute', left: VX, top: VY, width: VW, height: VH }}>
      {/* mueble */}
      <div style={{ position: 'absolute', inset: 0, borderRadius: 36, background: 'linear-gradient(180deg,#2E2342,#1C1529)', boxShadow: '0 60px 120px rgba(0,0,0,0.6), inset 0 0 0 3px rgba(255,255,255,0.08)' }} />
      <div style={{ position: 'absolute', left: 34, right: 34, top: 34, bottom: 150, borderRadius: 20, background: `radial-gradient(60% 70% at 50% 0%, rgba(201,173,245,${0.28 * luz}) 0%, rgba(22,16,31,0.95) 75%)`, boxShadow: 'inset 0 0 40px rgba(0,0,0,0.6)' }} />
      {/* luz de arriba */}
      <div style={{ position: 'absolute', left: VW / 2 - 200, top: 34, width: 400, height: 12, borderRadius: 99, background: `rgba(255,255,255,${0.9 * luz})`, boxShadow: `0 0 40px rgba(255,255,255,${0.6 * luz})` }} />
      {/* estante */}
      <div style={{ position: 'absolute', left: 34, right: 34, top: ESTANTE - VY, height: 22, background: 'linear-gradient(180deg,rgba(255,255,255,0.35),rgba(255,255,255,0.08))', boxShadow: '0 16px 30px rgba(0,0,0,0.5)' }} />
      {/* cartelitos */}
      {NIVELES.map((n, i) => (
        <div key={n.nombre} style={{ position: 'absolute', left: VW / 2 + (i - 1) * 270 - 100, width: 200, top: ESTANTE - VY + 40, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 24, letterSpacing: 3, color: 'rgba(240,235,250,0.45)' }}>
          {['1 VISITA', 'VUELVES', 'TU FAVORITO'][i]}
        </div>
      ))}
      {/* zócalo */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 150, borderRadius: '0 0 36px 36px', background: 'linear-gradient(180deg,#5B31A3,#3E2178)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontFamily: 'Mona', fontWeight: 900, fontSize: 54, letterSpacing: 4, color: TXT }}>MIS INSIGNIAS</span>
      </div>
    </div>
  );
};

const Vidrio = () => (
  <div style={{ position: 'absolute', left: VX + 34, top: VY + 34, width: VW - 68, height: VH - 184, borderRadius: 20, overflow: 'hidden', pointerEvents: 'none' }}>
    <div style={{ position: 'absolute', left: -200, top: -100, width: 160, height: 1400, background: 'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,0.10),rgba(255,255,255,0))', transform: 'rotate(28deg)' }} />
    <div style={{ position: 'absolute', left: 260, top: -100, width: 60, height: 1400, background: 'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,0.07),rgba(255,255,255,0))', transform: 'rotate(28deg)' }} />
    <div style={{ position: 'absolute', inset: 0, borderRadius: 20, boxShadow: 'inset 0 0 0 3px rgba(255,255,255,0.12)' }} />
  </div>
);

export const Vitrina15 = ({ audio = true }: { audio?: boolean }) => {
  const f = useCurrentFrame();
  const entra = sp(f, 14, 0.7);
  const baja = tw(f, FIN, FIN + 16, 0, 1, E_IO);
  const sale = tw(f, APP - 4, APP + 10, 0, 1, E_IN);
  const tel = sp(f - APP, 13, 0.7);
  const drop = f >= K(0) ? Math.exp(-(f - K(0)) / 7) : 0;
  return (
    <AbsoluteFill style={{ background: FONDO, overflow: 'hidden' }}>
      {audio && <Audio src={S('mezcla-vitrina.wav')} />}
      <AbsoluteFill style={{ background: `radial-gradient(70% 42% at 50% ${48 - baja * 20}%, rgba(91,49,163,${0.36 + drop * 0.35}) 0%, rgba(32,10,82,0.2) 50%, rgba(22,16,31,0) 78%)` }} />
      {/* textos */}
      <Titular f={f} en={2} sale={PAUSA - 4} top={190} size={90}>
        ¿Cliente fiel?
      </Titular>
      <Titular f={f} en={30} sale={PAUSA - 4} top={300} size={90} color={MENTA}>
        Que se note.
      </Titular>
      <Titular f={f} en={PAUSA} sale={K(0) - 4} top={210} size={70}>
        Cada vez que vuelves
        <br />a un local…
      </Titular>
      <Titular f={f} en={K(0)} sale={APP - 4} top={230} size={92} color={MENTA}>
        subes de nivel
      </Titular>
      <Titular f={f} en={APP + 2} sale={PERFIL - 4} top={150} size={84}>
        Míralas en la app
      </Titular>
      <Titular f={f} en={PERFIL} sale={FIN - 2} top={150} size={84}>
        y en tu <span style={{ color: MENTA }}>perfil</span>
      </Titular>
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${baja * 1700}px)`, opacity: 1 - tw(f, FIN + 6, FIN + 16, 0, 1) }}>
        {f < APP + 12 && (
          <div style={{ position: 'absolute', inset: 0, transform: `translateY(${(1 - entra) * 1400 + sale * 1500}px)` }}>
            <Vitrina f={f} />
            {[0, 1, 2].map((i) => (
              <Insignia key={i} f={f} i={i} />
            ))}
            <Vidrio />
            <Baifo pose={f < K(4) ? '3d-confundido.png' : '3d-festeja.png'} cx={900} base={1720} alto={300} style={{ transform: `rotate(${Math.sin(f / 8) * 3}deg) scale(${Math.min(1, sp(f - 20, 12, 0.6) * 1.2)})` }} />
          </div>
        )}
        {f >= APP - 2 && (
          <Telefono
            f={f}
            cx={540}
            top={270 + (1 - tel) * 1500}
            ancho={640}
            capas={[
              { src: 'insignias.jpg', en: 0 },
              { src: 'perfil.jpg', en: PERFIL },
            ]}
            style={{ transform: `rotate(${(1 - tel) * 6}deg)` }}
          />
        )}
      </div>
      {drop > 0 && <AbsoluteFill style={{ background: `rgba(98,240,182,${drop * 0.1})` }} />}
      <Cierre f={f} fin={FIN} golpe={GOLPE} bt={BT_V * 2} />
    </AbsoluteFill>
  );
};
