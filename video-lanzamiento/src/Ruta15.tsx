import { AbsoluteFill, Audio, Img, interpolate, useCurrentFrame } from 'remotion';
import { Baifo, Chip, Cierre, E_IN, E_IO, FONDO, LILA, MENTA, S, Telefono, Titular, TXT, sp, tw } from './kit15';

// Reel 09 «Ruta del mes» (15 s): un pasaporte que se abre con 3 casillas (Mush, Káva, Hey Bubble),
// la ruta real en el mapa de la app y la visita confirmada, los 3 sellos y lo que se gana (insignia, día doble, boleto).
// Música: Mixkit 32 desde 34,59 s; el golpe fuerte cae en el cuadro 120 (un tiempo = 18,11 cuadros).
export const DUR_RUTA = 450;
export const BT_R = 18.11;
export const K = (k: number) => Math.round(120 + BT_R * k);
export const ABRE = K(-4);
export const DROP = 120;
export const OK = K(3);
export const VUELVE = K(5);
export const SELLOS = [K(6), K(7), K(8)];
export const GANAS = K(9);
export const FIN = K(12);
export const GOLPE = K(17);

const LOCALES = [
  { logo: 'logos/mush.jpg', nombre: 'Mush' },
  { logo: 'logos/kava.jpg', nombre: 'Káva' },
  { logo: 'logos/heybubble.jpg', nombre: 'Hey Bubble!' },
];
const PW = 660;
const PH = 860;

const Casilla = ({ f, i }: { f: number; i: number }) => {
  const aparece = sp(f - (ABRE + 16 + i * 9), 11, 0.5);
  const t = SELLOS[i];
  const sellado = f >= t;
  const s = sellado ? sp(f - t, 12, 0.45) : 0;
  const L = LOCALES[i];
  const cx = [PW / 2 - 155, PW / 2 + 155, PW / 2][i];
  const y = [230, 230, 520][i];
  return (
    <div style={{ position: 'absolute', left: cx - 120, top: y, width: 240, textAlign: 'center', transform: `scale(${aparece})` }}>
      <div style={{ position: 'relative', margin: '0 auto', width: 190, height: 190, borderRadius: 999, border: sellado ? `8px solid ${MENTA}` : '5px dashed rgba(201,173,245,0.45)', boxSizing: 'border-box', overflow: 'hidden', background: '#1B1429', transform: `rotate(${sellado ? -8 + i * 7 : 0}deg) scale(${sellado ? interpolate(s, [0, 1], [1.6, 1]) : 1})`, boxShadow: sellado ? '0 0 30px rgba(98,240,182,0.45)' : undefined }}>
        <Img src={S(L.logo)} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: sellado ? undefined : 'grayscale(1) brightness(0.5)', opacity: sellado ? 1 : 0.45 }} />
      </div>
      {sellado && (
        <div style={{ position: 'absolute', left: 160, top: 140, width: 60, height: 60, borderRadius: 99, background: MENTA, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${s})`, boxShadow: '0 0 0 6px #241A38' }}>
          <svg width={34} height={26} viewBox="0 0 60 46">
            <path d="M5 24 L22 40 L55 6" stroke="#140d22" strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}
      <div style={{ marginTop: 12, fontFamily: 'Jakarta', fontWeight: 800, fontSize: 34, color: sellado ? MENTA : 'rgba(240,235,250,0.6)' }}>{L.nombre}</div>
    </div>
  );
};

const Pasaporte = ({ f }: { f: number }) => {
  const abre = tw(f, ABRE, ABRE + 16, 0, 1, E_IO);
  return (
    <div style={{ position: 'absolute', left: 540 - PW / 2, top: 0, width: PW, height: PH, perspective: 2200 }}>
      {/* página de adentro */}
      <div style={{ position: 'absolute', inset: 0, borderRadius: 30, background: 'linear-gradient(170deg,#2B2140,#1E1630 60%,#191226)', boxShadow: '0 50px 100px rgba(0,0,0,0.55), inset 0 0 0 2px rgba(255,255,255,0.06)' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 60, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 30, letterSpacing: 5, color: LILA }}>TU RUTA DEL MES</div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 104, textAlign: 'center', fontFamily: 'Mona', fontWeight: 900, fontSize: 64, color: TXT }}>3 locales</div>
        {[0, 1, 2].map((i) => (
          <Casilla key={i} f={f} i={i} />
        ))}
      </div>
      {/* tapa */}
      {abre < 1 && (
        <div style={{ position: 'absolute', inset: 0, borderRadius: 30, transformOrigin: '0% 50%', transform: `rotateY(${-abre * 170}deg)`, backfaceVisibility: 'hidden', background: 'linear-gradient(160deg,#6A3DBA 0%,#4A2490 55%,#33186A 100%)', boxShadow: '0 50px 100px rgba(0,0,0,0.55), inset 0 0 0 3px rgba(255,255,255,0.10), inset 14px 0 0 rgba(0,0,0,0.18)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 34 }}>
          <div style={{ width: 230, height: 230, borderRadius: 999, overflow: 'hidden', boxShadow: '0 0 0 6px rgba(98,240,182,0.6)' }}>
            <Img src={S('logo-solo-morado.png')} style={{ width: '100%', height: '100%' }} />
          </div>
          <div style={{ fontFamily: 'Mona', fontWeight: 900, fontSize: 76, letterSpacing: 2, color: MENTA, textAlign: 'center', lineHeight: 1 }}>
            RUTA
            <br />
            DEL MES
          </div>
          <div style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 28, letterSpacing: 8, color: 'rgba(240,235,250,0.7)' }}>PASAPORTE CAMINA</div>
        </div>
      )}
    </div>
  );
};

const PREMIOS_RUTA = ['Insignia del mes', 'Día doble', 'Boleto del sorteo'];

export const Ruta15 = ({ audio = true }: { audio?: boolean }) => {
  const f = useCurrentFrame();
  const entra = sp(f, 14, 0.7);
  const baja = tw(f, FIN, FIN + 16, 0, 1, E_IO);
  const sale = tw(f, DROP - 4, DROP + 10, 0, 1, E_IN);
  const vuelve = sp(f - VUELVE, 13, 0.7);
  const tel = sp(f - DROP, 13, 0.7);
  const telSale = tw(f, VUELVE - 6, VUELVE + 8, 0, 1, E_IN);
  const drop = f >= DROP ? Math.exp(-(f - DROP) / 7) : 0;
  const pasaY = f < VUELVE ? 520 + (1 - entra) * 1300 - sale * 1500 : 440 + (1 - vuelve) * 1500 - tw(f, GANAS, GANAS + 12, 0, 120, E_IO);
  const escala = f < VUELVE ? 1 : 1 - tw(f, GANAS, GANAS + 12, 0, 0.12, E_IO);
  return (
    <AbsoluteFill style={{ background: FONDO, overflow: 'hidden' }}>
      {audio && <Audio src={S('mezcla-ruta.wav')} />}
      <AbsoluteFill style={{ background: `radial-gradient(70% 42% at 50% ${50 - baja * 20}%, rgba(91,49,163,${0.38 + drop * 0.4}) 0%, rgba(32,10,82,0.2) 50%, rgba(22,16,31,0) 78%)` }} />
      {/* textos */}
      <Titular f={f} en={2} sale={ABRE + 30} top={200} size={84}>
        Cada mes,
        <br />
        <span style={{ color: MENTA }}>una ruta nueva</span>
      </Titular>
      <Titular f={f} en={ABRE + 34} sale={DROP - 4} top={230} size={80}>
        3 locales. 1 recorrido.
      </Titular>
      <Titular f={f} en={DROP} sale={OK - 4} top={190} size={92} color={MENTA}>
        Camina la ruta
      </Titular>
      <Titular f={f} en={OK} sale={VUELVE - 4} top={190} size={92}>
        Visita cada local
      </Titular>
      <Titular f={f} en={VUELVE + 2} sale={GANAS - 4} top={200} size={88}>
        Junta los <span style={{ color: MENTA }}>3 sellos</span>
      </Titular>
      <Titular f={f} en={GANAS} sale={FIN - 2} top={200} size={84}>
        y te llevas
      </Titular>
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${baja * 1700}px)`, opacity: 1 - tw(f, FIN + 6, FIN + 16, 0, 1) }}>
        {/* pasaporte */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: pasaY, height: PH, transform: `scale(${escala})`, transformOrigin: '50% 0%' }}>
          <Pasaporte f={f} />
        </div>
        {/* teléfono con la ruta real */}
        {f >= DROP - 2 && f < VUELVE + 10 && (
          <Telefono
            f={f}
            cx={540}
            top={330 + (1 - tel) * 1500 + telSale * 1500}
            ancho={640}
            capas={[
              { src: 'ruta.jpg', en: 0 },
              { src: 'ruta_ok.jpg', en: OK, de: 'abajo' },
            ]}
            style={{ transform: `rotate(${(1 - tel) * -6}deg)` }}
          />
        )}
        {/* lo que se gana */}
        {f >= GANAS && (
          <div style={{ position: 'absolute', left: 0, right: 0, top: 1300, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 }}>
            {PREMIOS_RUTA.map((p, i) => {
              const s = sp(f - GANAS - 6 - i * 6, 10, 0.45);
              return (
                <div key={p} style={{ transform: `scale(${s})` }}>
                  <Chip bg={i === 0 ? MENTA : i === 1 ? LILA : '#F2985C'} style={{ fontSize: 46, padding: '14px 40px' }}>
                    {p}
                  </Chip>
                </div>
              );
            })}
          </div>
        )}
        {/* Baifo mira el pasaporte al principio */}
        {f < DROP && <Baifo pose="3d-saluda.png" cx={890} base={1640 + (1 - entra) * 600 + sale * 800} alto={330} style={{ transform: `rotate(${Math.sin(f / 8) * 3}deg)` }} />}
      </div>
      {drop > 0 && <AbsoluteFill style={{ background: `rgba(98,240,182,${drop * 0.12})` }} />}
      <Cierre f={f} fin={FIN} golpe={GOLPE} bt={BT_R * 2} />
    </AbsoluteFill>
  );
};

