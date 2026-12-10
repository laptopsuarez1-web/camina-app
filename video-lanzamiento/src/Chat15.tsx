import { AbsoluteFill, Audio, useCurrentFrame } from 'remotion';
import { Baifo, Cierre, E_IN, E_IO, FONDO, LILA, MENTA, S, Telefono, Titular, TXT, sp, tw } from './kit15';

// Reel 11 «Comunidad» (15 s): una charla de grupo que aparece burbuja por burbuja (textos del chat real de la app)
// → el teléfono con la meta del grupo, el ranking semanal y la invitación a amigos (+5 Puntos).
// Música: Mixkit 953 desde 0,44 s (152 BPM; un tiempo = 11,84 cuadros).
export const DUR_CHAT = 450;
export const BT_CH = 11.84;
export const B = (k: number) => Math.round(BT_CH * k);
export const MSJ = [B(2), B(4), B(6), B(8), B(10)];
export const APP = B(13);
export const META = B(19);
export const INVITA = B(25);
export const FIN = B(31);
export const GOLPE = B(37);

const CHAT = [
  { quien: 'Camila', letra: 'C', texto: 'Buen día, equipo. ¿Quién se anota a caminar el sábado por la plaza?', tu: false },
  { quien: 'Lucía', letra: 'L', texto: 'Yo voy, salgo a las 7', tu: false },
  { quien: 'Joaquín', letra: 'J', texto: 'Cuenten conmigo. Ayer hice 13 mil', tu: false },
  { quien: 'Sebastián', letra: 'S', texto: 'Qué máquina, Joaquín', tu: false },
  { quien: 'Tú', letra: 'V', texto: 'Yo también voy. Llevo agua para todos', tu: true },
];
const Y = [400, 650, 830, 1060, 1230];

const Burbuja = ({ f, i }: { f: number; i: number }) => {
  const m = CHAT[i];
  const t = MSJ[i];
  if (f < t) return null;
  const s = sp(f - t, 11, 0.45);
  return (
    <div style={{ position: 'absolute', left: 60, right: 60, top: Y[i], display: 'flex', flexDirection: m.tu ? 'row-reverse' : 'row', alignItems: 'flex-end', gap: 18, opacity: Math.min(1, s * 2), transform: `translateY(${(1 - s) * 40}px) scale(${0.8 + 0.2 * s})`, transformOrigin: m.tu ? '100% 100%' : '0% 100%' }}>
      {!m.tu && (
        <div style={{ width: 78, height: 78, flex: 'none', borderRadius: 99, background: i % 2 ? LILA : MENTA, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 38, color: '#140d22' }}>{m.letra}</div>
      )}
      <div style={{ maxWidth: 720 }}>
        {!m.tu && <div style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: 28, color: LILA, marginBottom: 6, marginLeft: 8 }}>{m.quien}</div>}
        <div style={{ padding: '22px 30px', borderRadius: 34, borderBottomLeftRadius: m.tu ? 34 : 8, borderBottomRightRadius: m.tu ? 8 : 34, background: m.tu ? MENTA : TXT, color: '#140d22', fontFamily: 'Jakarta', fontWeight: 700, fontSize: 40, lineHeight: 1.25, boxShadow: '0 16px 30px rgba(0,0,0,0.35)' }}>{m.texto}</div>
      </div>
    </div>
  );
};

const Escribiendo = ({ f, en }: { f: number; en: number }) => {
  if (f < en - 9 || f >= en) return null;
  return (
    <div style={{ position: 'absolute', right: 60, top: Y[4] + 30, padding: '20px 30px', borderRadius: 34, background: 'rgba(98,240,182,0.25)', display: 'flex', gap: 10 }}>
      {[0, 1, 2].map((k) => (
        <div key={k} style={{ width: 16, height: 16, borderRadius: 99, background: MENTA, transform: `translateY(${Math.sin((f + k * 3) / 2) * 5}px)` }} />
      ))}
    </div>
  );
};

export const Chat15 = ({ audio = true }: { audio?: boolean }) => {
  const f = useCurrentFrame();
  const baja = tw(f, FIN, FIN + 16, 0, 1, E_IO);
  const sale = tw(f, APP - 4, APP + 10, 0, 1, E_IN);
  const tel = sp(f - APP, 13, 0.7);
  return (
    <AbsoluteFill style={{ background: FONDO, overflow: 'hidden' }}>
      {audio && <Audio src={S('mezcla-chat.wav')} />}
      <AbsoluteFill style={{ background: `radial-gradient(70% 42% at 50% ${48 - baja * 20}%, rgba(91,49,163,0.38) 0%, rgba(32,10,82,0.2) 50%, rgba(22,16,31,0) 78%)` }} />
      {/* textos */}
      <Titular f={f} en={2} sale={APP - 4} top={190} size={80}>
        Caminar es mejor
        <br />
        <span style={{ color: MENTA }}>en grupo</span>
      </Titular>
      <Titular f={f} en={APP + 2} sale={META - 4} top={150} size={84}>
        Metas en <span style={{ color: MENTA }}>equipo</span>
      </Titular>
      <Titular f={f} en={META} sale={INVITA - 4} top={150} size={84}>
        Ranking <span style={{ color: MENTA }}>semanal</span>
      </Titular>
      <Titular f={f} en={INVITA} sale={FIN - 2} top={150} size={76}>
        Invita amigos: <span style={{ color: MENTA }}>+5 Puntos</span>
      </Titular>
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${baja * 1700}px)`, opacity: 1 - tw(f, FIN + 6, FIN + 16, 0, 1) }}>
        {f < APP + 12 && (
          <div style={{ position: 'absolute', inset: 0, transform: `translateY(${-sale * 1500}px)`, opacity: 1 - sale }}>
            {CHAT.map((_, i) => (
              <Burbuja key={i} f={f} i={i} />
            ))}
            <Escribiendo f={f} en={MSJ[4]} />
            <Baifo pose={f < MSJ[4] ? '3d-saluda.png' : '3d-festeja.png'} cx={540} base={1760} alto={330} style={{ transform: `translateY(${-Math.abs(Math.sin((f / (BT_CH * 2)) * Math.PI)) * 14}px) scale(${Math.min(1, sp(f - 6, 12, 0.6) * 1.2)})` }} />
          </div>
        )}
        {f >= APP - 2 && (
          <Telefono
            f={f}
            cx={540}
            top={270 + (1 - tel) * 1500}
            ancho={640}
            capas={[
              { src: 'grupo.jpg', en: 0 },
              { src: 'ranking.jpg', en: META },
              { src: 'puntos.jpg', en: INVITA },
            ]}
            style={{ transform: `rotate(${(1 - tel) * 6}deg)` }}
          />
        )}
      </div>
      <Cierre f={f} fin={FIN} golpe={GOLPE} bt={BT_CH * 4} />
    </AbsoluteFill>
  );
};
