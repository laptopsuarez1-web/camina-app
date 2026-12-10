import { AbsoluteFill, Audio, useCurrentFrame } from 'remotion';
import { Baifo, Cierre, E_IO, FONDO, LILA, MENTA, S, Telefono, Titular, TXT, sp, tw } from './kit15';

// Reel 08 «Próxima parada» (15 s): recorrido por la app como una línea de transporte.
// Baifo viaja por 5 paradas (Inicio, Actividad, Mapa, Comunidad, Perfil) y en cada una el teléfono
// muestra la pantalla real. Música: Mixkit 8 desde 0,58 s (112 BPM; un tiempo = 16,02 cuadros).
export const DUR_TOUR = 450;
export const BT_T = 16.02;
export const B = (k: number) => Math.round(BT_T * k);
export const PARADA = [B(4), B(8), B(12), B(16), B(20)];
export const FIN = B(22);
export const GOLPE = B(27);

const NOMBRES = ['Inicio', 'Actividad', 'Mapa', 'Comunidad', 'Perfil'];
const DICE = ['Tus pasos del día', 'Tu semana y tu racha', 'Locales cerca de ti', 'Grupos con tus amigos', 'Tus insignias'];
const PANT = ['inicio.jpg', 'actividad.jpg', 'mapa.jpg', 'grupos.jpg', 'perfil.jpg'];
const LX = (i: number) => 130 + i * 205;
const LY = 545;

const xBaifo = (f: number) => {
  let x = -80;
  PARADA.forEach((t, i) => {
    const desde = i === 0 ? -80 : LX(i - 1);
    if (f >= t - 26) x = desde + (LX(i) - desde) * tw(f, t - 26, t, 0, 1, E_IO);
  });
  return x;
};

const Linea = ({ f }: { f: number }) => {
  const dibuja = tw(f, 4, 40, 0, 1, E_IO);
  const xb = xBaifo(f);
  const lleno = Math.max(0, Math.min(1, (xb - LX(0)) / (LX(4) - LX(0))));
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <div style={{ position: 'absolute', left: LX(0), top: LY - 8, width: (LX(4) - LX(0)) * dibuja, height: 16, borderRadius: 99, background: 'rgba(201,173,245,0.25)' }} />
      <div style={{ position: 'absolute', left: LX(0), top: LY - 8, width: (LX(4) - LX(0)) * lleno, height: 16, borderRadius: 99, background: MENTA, boxShadow: '0 0 18px rgba(98,240,182,0.6)' }} />
      {NOMBRES.map((n, i) => {
        const s = sp(f - 8 - i * 5, 10, 0.5);
        const llego = f >= PARADA[i];
        const late = llego ? 1 + 0.35 * Math.exp(-(f - PARADA[i]) / 5) : 1;
        const actual = llego && (i === 4 || f < PARADA[i + 1]);
        return (
          <div key={i}>
            <div style={{ position: 'absolute', left: LX(i) - 22, top: LY - 22, width: 44, height: 44, borderRadius: 99, background: llego ? MENTA : FONDO, border: `7px solid ${llego ? MENTA : LILA}`, boxSizing: 'border-box', transform: `scale(${s * late})`, boxShadow: actual ? '0 0 0 10px rgba(98,240,182,0.18), 0 0 30px rgba(98,240,182,0.6)' : undefined }} />
            <div style={{ position: 'absolute', left: LX(i) - 100, width: 200, top: LY + 32, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 28, color: actual ? MENTA : 'rgba(240,235,250,0.55)', opacity: s }}>{n}</div>
          </div>
        );
      })}
    </div>
  );
};

export const Tour15 = ({ audio = true }: { audio?: boolean }) => {
  const f = useCurrentFrame();
  const baja = tw(f, FIN, FIN + 16, 0, 1, E_IO);
  const tel = sp(f - B(3), 13, 0.7);
  const xb = xBaifo(f);
  const anda = PARADA.some((t) => f >= t - 26 && f < t) ? Math.abs(Math.sin((f / 8) * Math.PI)) : 0;
  return (
    <AbsoluteFill style={{ background: FONDO, overflow: 'hidden' }}>
      {audio && <Audio src={S('mezcla-tour.wav')} />}
      <AbsoluteFill style={{ background: `radial-gradient(70% 40% at 50% ${55 - baja * 25}%, rgba(91,49,163,0.4) 0%, rgba(32,10,82,0.2) 50%, rgba(22,16,31,0) 78%)` }} />
      {/* textos */}
      <Titular f={f} en={2} sale={PARADA[0] - 6} top={170} size={120} color={MENTA}>
        Súbete.
      </Titular>
      <Titular f={f} en={10} sale={PARADA[0] - 6} top={320} size={46} color={TXT} peso={700}>
        Te muestro Camina en 15 segundos
      </Titular>
      {PARADA.map((t, i) => (
        <div key={i}>
          <Titular f={f} en={t - 2} sale={(PARADA[i + 1] ?? FIN) - 4} top={150} size={34} color={LILA} peso={800}>
            PRÓXIMA PARADA
          </Titular>
          <Titular f={f} en={t} sale={(PARADA[i + 1] ?? FIN) - 4} top={200} size={104} color={MENTA} peso={900}>
            {NOMBRES[i]}
          </Titular>
          <Titular f={f} en={t + 4} sale={(PARADA[i + 1] ?? FIN) - 4} top={325} size={46} color={TXT} peso={700}>
            {DICE[i]}
          </Titular>
        </div>
      ))}
      {/* línea, Baifo y teléfono */}
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${baja * 1700}px)`, opacity: 1 - tw(f, FIN + 6, FIN + 16, 0, 1) }}>
        <Linea f={f} />
        <Baifo pose={anda > 0 || f < PARADA[0] ? '3d-camina.png' : '3d-saluda.png'} cx={xb} base={LY - 10} alto={130} style={{ transform: `translateY(${-anda * 10}px)` }} />
        <Telefono
          f={f}
          cx={540}
          top={665 + (1 - tel) * 1400}
          ancho={560}
          capas={PANT.map((src, i) => ({ src, en: i === 0 ? 0 : PARADA[i] }))}
          style={{ transform: `rotate(${(1 - tel) * 6}deg)` }}
        />
      </div>
      <Cierre f={f} fin={FIN} golpe={GOLPE} bt={BT_T * 2} />
    </AbsoluteFill>
  );
};
