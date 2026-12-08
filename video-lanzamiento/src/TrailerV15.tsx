import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import './marca';

// CAMINA · Tráiler v15 (toma 2: muchos pies caminando, Mixkit 25890, muchas piernas caminando en la calle, desde 2 s). Antes: v13 (todos los locales sin Coco, cierre sin ciudad, trompetas desde Camina y gana). Antes: v12 (canje con La Galera, inicio con Tarija). Antes: Tráiler v11 (43 s, 1080x1920, 30 fps). Base: tráiler v8 (t11/v8.mp4).
// Cambios: inicio con tomas luminosas reales (Mixkit 4K), premios 2 Salteñas La Galera + Macarons Ulu,
// descuento Combo Hey Bubble!, y círculo con los locales actuales girando (antes: Tarija). El resto es v8 (+2 s).
export const DUR_T15 = 1290;

const MENTA = '#62F0B6';
const MENTA2 = '#7BFBB4';
const LILA = '#C3B2E6';
const NEGRO = '#030305';

const cl = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const E_OUT = Easing.bezier(0.16, 1, 0.3, 1);
const E_IO = Easing.bezier(0.65, 0, 0.35, 1);
const E_IN = Easing.bezier(0.7, 0, 0.84, 0);
const E_BACK = Easing.bezier(0.34, 1.56, 0.64, 1);
const tw = (f: number, a: number, b: number, v0: number, v1: number, e = E_OUT) => interpolate(f, [a, b], [v0, v1], { ...cl, easing: e });
const pad = (n: number) => String(Math.max(0, Math.round(n))).padStart(4, '0');
const miles = (n: number) => Math.floor(n).toLocaleString('de-DE');

// ---------- piezas ----------

// Palabra cinética: entra con escala, desenfoque y ancho variable; sale con desenfoque.
const Palabra = ({
  t,
  fin,
  children,
  size = 200,
  color = '#fff',
  y,
  w0 = 75,
  w1 = 112,
  peso = 900,
  sale = 6,
  style,
}: {
  t: number;
  fin: number;
  children: ReactNode;
  size?: number;
  color?: string;
  y: number;
  w0?: number;
  w1?: number;
  peso?: number;
  sale?: number;
  style?: CSSProperties;
}) => {
  const f = useCurrentFrame();
  if (f < t || f >= fin) return null;
  const k = f - t;
  const s = tw(k, 0, 9, 1.25, 1) * interpolate(f, [t, fin], [1, 1.04]);
  const blur = tw(k, 0, 6, 16, 0) + tw(f, fin - sale, fin, 0, 18, E_IN);
  const o = tw(k, 0, 3, 0, 1) * tw(f, fin - sale, fin, 1, 0, E_IN);
  const wd = tw(k, 0, 14, w0, w1);
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: y,
        textAlign: 'center',
        fontFamily: 'Mona',
        fontWeight: peso,
        fontSize: size,
        lineHeight: 0.9,
        letterSpacing: '-0.02em',
        fontVariationSettings: `"wdth" ${wd}`,
        color,
        whiteSpace: 'nowrap',
        transform: `scale(${s})`,
        filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
        opacity: o,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

// Texto chico de apoyo (Plus Jakarta, como la app).
const Apoyo = ({ t, fin, y, children, size = 44, color = 'rgba(255,255,255,0.78)', esp = '0.02em', peso = 700 }: { t: number; fin: number; y: number; children: ReactNode; size?: number; color?: string; esp?: string; peso?: number }) => {
  const f = useCurrentFrame();
  if (f < t || f >= fin) return null;
  const o = tw(f, t, t + 10, 0, 1) * tw(f, fin - 6, fin, 1, 0, E_IN);
  return (
    <div style={{ position: 'absolute', left: 60, right: 60, top: y, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: peso, fontSize: size, letterSpacing: esp, color, opacity: o, transform: `translateY(${tw(f, t, t + 14, 24, 0)}px)` }}>
      {children}
    </div>
  );
};

// Fondo: negro con dos luces muy suaves (menta y morado) que respiran.
const Fondo = () => {
  const f = useCurrentFrame();
  const a = 0.5 + 0.5 * Math.sin(f / 40);
  return (
    <AbsoluteFill style={{ background: NEGRO }}>
      <AbsoluteFill style={{ background: `radial-gradient(60% 40% at ${30 + 10 * a}% 18%, rgba(98,240,182,0.07) 0%, rgba(98,240,182,0) 70%), radial-gradient(70% 45% at ${75 - 8 * a}% 88%, rgba(120,70,255,0.10) 0%, rgba(120,70,255,0) 70%)` }} />
    </AbsoluteFill>
  );
};

// Grano fino de película (estático por cuadro, muy sutil).
const Grano = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity: 0.06, mixBlendMode: 'screen' }}>
      <svg width="1080" height="1920">
        <filter id="g">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 12} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="1080" height="1920" filter="url(#g)" />
      </svg>
    </AbsoluteFill>
  );
};


// Toque en pantalla: círculo blanco que se aprieta y suelta una onda.
const Toque = ({ t, x, y }: { t: number; x: number; y: number }) => {
  const f = useCurrentFrame();
  if (f < t - 6 || f > t + 18) return null;
  const k = f - t;
  const s = k < 0 ? tw(k, -6, 0, 1.4, 0.8) : tw(k, 0, 10, 0.8, 1);
  const o = k < 0 ? tw(k, -6, -2, 0, 0.9) : tw(k, 2, 14, 0.9, 0);
  const w = tw(k, 0, 18, 0, 1);
  return (
    <>
      <div style={{ position: 'absolute', left: x - 48, top: y - 48, width: 96, height: 96, borderRadius: 48, background: 'rgba(255,255,255,0.55)', border: '4px solid rgba(255,255,255,0.95)', transform: `scale(${s})`, opacity: o }} />
      {k >= 0 && <div style={{ position: 'absolute', left: x - 60 - 70 * w, top: y - 60 - 70 * w, width: 120 + 140 * w, height: 120 + 140 * w, borderRadius: '50%', border: `${6 * (1 - w)}px solid ${MENTA}`, opacity: 1 - w }} />}
    </>
  );
};

// Ondas que salen de un punto (golpes, sello, canje).
const Ondas = ({ t, x, y, r, n = 3, sep = 5, dur = 26, color = MENTA, crece = 1.4, grosor = 8 }: { t: number; x: number; y: number; r: number; n?: number; sep?: number; dur?: number; color?: string; crece?: number; grosor?: number }) => {
  const f = useCurrentFrame();
  if (f < t || f > t + dur + sep * n) return null;
  return (
    <>
      {Array.from({ length: n }).map((_, i) => {
        const w = tw(f, t + i * sep, t + i * sep + dur, 0, 1, Easing.out(Easing.cubic));
        if (f < t + i * sep) return null;
        const rr = r * (1 + crece * w);
        return <div key={i} style={{ position: 'absolute', left: x - rr, top: y - rr, width: rr * 2, height: rr * 2, borderRadius: '50%', border: `${grosor * (1 - 0.7 * w)}px solid ${color}`, opacity: interpolate(w, [0, 0.1, 1], [0, 0.8, 0]) }} />;
      })}
    </>
  );
};

// Chispas que salen disparadas (festejo).
const Chispas = ({ t, x, y, n = 22, dist = 420, dur = 34, seed = 1 }: { t: number; x: number; y: number; n?: number; dist?: number; dur?: number; seed?: number }) => {
  const f = useCurrentFrame();
  if (f < t || f > t + dur) return null;
  const k = (f - t) / dur;
  const e = 1 - Math.pow(1 - k, 3);
  return (
    <>
      {Array.from({ length: n }).map((_, i) => {
        const a = (i / n) * Math.PI * 2 + ((i * 37 + seed * 11) % 10) * 0.05;
        const d = dist * (0.55 + (((i * 53 + seed * 7) % 10) / 10) * 0.6) * e;
        const sz = 10 + ((i * 29) % 5) * 4;
        const col = i % 3 === 0 ? '#FFD45C' : i % 3 === 1 ? MENTA : '#fff';
        return <div key={i} style={{ position: 'absolute', left: x + Math.cos(a) * d - sz / 2, top: y + Math.sin(a) * d - sz / 2 + 120 * k * k, width: sz, height: i % 2 ? sz : sz * 2.2, borderRadius: i % 2 ? sz : 3, background: col, opacity: 1 - k, transform: `rotate(${a * 57 + 300 * k}deg)` }} />;
      })}
    </>
  );
};

// Cuadro de una grabación real de la app (1080x1920), elegido por número.
const Cuadro = ({ clip, n, style }: { clip: string; n: number; style?: CSSProperties }) => <Img src={staticFile(`t12/${clip}/${pad(n)}.jpg`)} style={{ width: 1080, height: 1920, display: 'block', ...style }} />;

// La pantalla de la app como tarjeta: entera, con esquinas de teléfono y un borde de luz.
const Tarjeta = ({ children, s = 1, x = 0, y = 0, radio = 64, luz = 1, rot = 0, persp = 0 }: { children: ReactNode; s?: number; x?: number; y?: number; radio?: number; luz?: number; rot?: number; persp?: number }) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top: 0,
      width: 1080,
      height: 1920,
      transformOrigin: '540px 960px',
      transform: `translate(${x}px, ${y}px) ${persp ? `perspective(2400px) rotateY(${persp}deg)` : ''} rotate(${rot}deg) scale(${s})`,
      borderRadius: radio / Math.max(0.3, s),
      overflow: 'hidden',
      boxShadow: `0 0 0 ${3 / s}px rgba(255,255,255,${0.12 * luz}), 0 0 ${120 / s}px rgba(98,240,182,${0.22 * luz}), 0 ${60 / s}px ${140 / s}px rgba(0,0,0,0.8)`,
    }}
  >
    {children}
  </div>
);

// Chip de paso (1, 2, 3) para el canje.
const PasoCanje = ({ t, fin, n, texto, y = 150 }: { t: number; fin: number; n: number; texto: string; y?: number }) => {
  const f = useCurrentFrame();
  if (f < t || f >= fin) return null;
  const k = f - t;
  const o = tw(k, 0, 6, 0, 1) * tw(f, fin - 6, fin, 1, 0, E_IN);
  const sx = tw(k, 0, 12, 0.6, 1, E_BACK);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: y, display: 'flex', justifyContent: 'center', opacity: o }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 26, transform: `scale(${sx})` }}>
        <div style={{ width: 104, height: 104, borderRadius: 52, background: MENTA, color: '#0B1F17', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Mona', fontWeight: 900, fontSize: 64, fontVariationSettings: '"wdth" 100' }}>{n}</div>
        <div style={{ fontFamily: 'Mona', fontWeight: 900, fontSize: 84, color: '#fff', letterSpacing: '-0.02em', fontVariationSettings: `"wdth" ${tw(k, 0, 14, 80, 108)}`, whiteSpace: 'nowrap' }}>{texto}</div>
      </div>
    </div>
  );
};


// ---------- ESCENA 3 · Canje completo (300-540) ----------
// Cuadros de la grabación: lista 0-20, baja 20-56, toca Panchito 68 (ficha), toca la foto 104 (hoja del premio),
// "Canjear por 38" 149 (código), escribe 4821 173-197, "Canjear" 207 → ¡Canje confirmado! con Baifo.
const MAPA_CANJE: [number, number][] = [
  [0, 24],
  [22, 56],
  [28, 66],
  [30, 68],
  [58, 102],
  [60, 104],
  [94, 146],
  [96, 149],
  [110, 172],
  [134, 200],
  [138, 207],
  [240, 309],
];
const recCanje = (k: number) => interpolate(k, MAPA_CANJE.map((p) => p[0]), MAPA_CANJE.map((p) => p[1]), cl);

const Canje = () => {
  const f = useCurrentFrame(); // 0 = cuadro 300
  const n = recCanje(f);
  // cámara: tarjeta a 0.8 y se acerca al código y al festejo
  const zc = tw(f, 100, 118, 0, 1, E_IO) * (1 - tw(f, 136, 150, 0, 1, E_IO));
  const zf = tw(f, 146, 170, 0, 1, E_IO);
  const s = 0.74 + 0.24 * zc + 0.08 * zf;
  // foco del acercamiento (en coordenadas de la pantalla): código y = 1260, festejo y = 950
  const fy = interpolate(zc, [0, 1], [960, 1250]);
  const ty = 110 + (960 - fy) * (s - 0.74) + interpolate(zf, [0, 1], [0, 40]);
  const sal = tw(f, 226, 240, 0, 1, E_IN);
  const sc = s * (1 - 0.15 * sal);
  // posición de un punto de la pantalla en el cuadro final (para los toques)
  const P = (x: number, y: number) => ({ x: 540 + (x - 540) * sc, y: 960 + ty + (y - 960) * sc });
  const t1 = P(264, 1456);
  const t2 = P(192, 1600);
  const t3 = P(540, 1778);
  const t4 = P(540, 1669);
  const baifo = P(540, 790);
  return (
    <AbsoluteFill style={{ opacity: 1 - sal }}>
      <Tarjeta s={sc} y={ty}>
        <Cuadro clip="canjes" n={n} />
      </Tarjeta>
      <Toque t={30} x={t1.x} y={t1.y} />
      <Toque t={60} x={t2.x} y={t2.y} />
      <Toque t={96} x={t3.x} y={t3.y} />
      <Toque t={138} x={t4.x} y={t4.y} />
      <Ondas t={150} x={baifo.x} y={baifo.y} r={180} n={3} sep={6} dur={34} crece={1.6} />
      <Chispas t={150} x={baifo.x} y={baifo.y} n={28} dist={520} dur={40} seed={3} />
      {/* degradé para leer los pasos arriba */}
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(3,3,5,0.95) 0%, rgba(3,3,5,0.7) 17%, rgba(3,3,5,0) 27%)' }} />
      <PasoCanje t={0} fin={58} n={1} texto="ELIGE TU PREMIO" y={200} />
      <PasoCanje t={58} fin={138} n={2} texto="PIDE EL CÓDIGO" y={200} />
      <PasoCanje t={140} fin={240} n={3} texto="¡LISTO!" y={200} />
      <Apoyo t={62} fin={138} y={330} size={38} color="rgba(255,255,255,0.75)">
        El local te lo dice y lo escribes en la app
      </Apoyo>
      <Apoyo t={150} fin={240} y={330} size={38} color="rgba(255,255,255,0.75)">
        Te llevas tu premio al instante
      </Apoyo>
    </AbsoluteFill>
  );
};


// ---------- INICIO (0-210): tomas reales con luz ----------
const TOMAS: { src: string; s: number; fin: number; img?: boolean }[] = [
  { src: 't12/v/a.mp4', s: 0, fin: 45 },
  { src: 't13/v/pies.mp4', s: 45, fin: 90 },
  { src: 't12/c.jpg', s: 90, fin: 120, img: true },
  { src: 't12/v/d.mp4', s: 120, fin: 150 },
  { src: 't12/v/e.mp4', s: 150, fin: 179 },
  { src: 't12/v/f.mp4', s: 179, fin: 210 },
];

const Lineas = ({ t, fin, y, lineas, size = 190, sale = 6 }: { t: number; fin: number; y: number; lineas: { txt: string; color?: string }[]; size?: number; sale?: number }) => {
  const f = useCurrentFrame();
  if (f < t || f >= fin) return null;
  return (
    <>
      {lineas.map((l, i) => {
        const tt = t + i * 3;
        if (f < tt) return null;
        const k = f - tt;
        const s = tw(k, 0, 9, 1.3, 1) * interpolate(f, [t, fin], [1, 1.04]);
        const blur = tw(k, 0, 6, 16, 0) + tw(f, fin - sale, fin, 0, 18, E_IN);
        const o = tw(k, 0, 3, 0, 1) * tw(f, fin - sale, fin, 1, 0, E_IN);
        return (
          <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: y + i * size * 0.92, textAlign: 'center', fontFamily: 'Mona', fontWeight: 900, fontSize: size, lineHeight: 0.9, letterSpacing: '-0.02em', fontVariationSettings: `"wdth" ${tw(k, 0, 14, 75, 104)}`, color: l.color ?? '#fff', whiteSpace: 'nowrap', transform: `scale(${s})`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined, opacity: o, textShadow: '0 8px 50px rgba(0,0,0,0.45)' }}>
            {l.txt}
          </div>
        );
      })}
    </>
  );
};

const Inicio = () => {
  const f = useCurrentFrame();
  const negro = tw(f, 196, 209, 0, 1, E_IN);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {TOMAS.map((t) => (
        <Sequence key={t.src} from={t.s} durationInFrames={t.fin - t.s} layout="none">
          <AbsoluteFill style={{ overflow: 'hidden' }}>
            {t.img ? <Img src={staticFile(t.src)} style={{ width: 1080, height: 1920, objectFit: 'cover', transform: `scale(${interpolate(f, [t.s, t.fin], [1.18, 1.04])})`, filter: 'contrast(1.06) saturate(1.1)' }} /> : <OffthreadVideo src={staticFile(t.src)} muted style={{ width: 1080, height: 1920, transform: `scale(${interpolate(f, [t.s, t.fin], [1.1, 1.0])})`, filter: 'contrast(1.06) saturate(1.08)' }} />}
          </AbsoluteFill>
        </Sequence>
      ))}
      {/* sombra suave para que el texto se lea sobre la luz */}
      <AbsoluteFill style={{ background: 'radial-gradient(90% 38% at 50% 46%, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0) 100%), linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.35) 100%)' }} />
      {/* destello en cada corte */}
      {TOMAS.slice(1).map((t) => (
        <AbsoluteFill key={t.s} style={{ background: '#fff', opacity: f >= t.s && f < t.s + 4 ? tw(f, t.s, t.s + 4, t.s === 90 ? 0.35 : 0.14, 0, E_OUT) : 0 }} />
      ))}
      <Lineas t={30} fin={88} y={720} size={156} lineas={[{ txt: 'TODOS' }, { txt: 'LOS DÍAS' }]} />
      <Lineas t={92} fin={119} y={820} size={184} sale={3} lineas={[{ txt: 'CAMINAS.', color: MENTA }]} />
      <Lineas t={120} fin={176} y={720} size={160} lineas={[{ txt: 'MILES' }, { txt: 'DE PASOS' }]} />
      <Lineas t={179} fin={205} y={740} size={132} lineas={[{ txt: 'Y NADIE' }, { txt: 'LOS CUENTA.' }]} />
      <AbsoluteFill style={{ background: '#000', opacity: negro }} />
    </AbsoluteFill>
  );
};

// ---------- CAMINA Y GANA · premios y descuentos (reel 30-112) ----------
const PREMIOS = [
  { img: 't11/img/p-saltenas.jpg', nombre: '2 Salteñas', tag: 'GRATIS', local: 'La Galera', x: 250, y: 1270, t: 52 },
  { img: 't11/img/p-macarons.jpg', nombre: 'Macarons', tag: 'GRATIS', local: 'Ulu', x: 830, y: 1270, t: 60 },
];

const Gancho = () => {
  const f = useCurrentFrame() + 30;
  const mascara = 1;
  const sube = tw(f, 40, 56, 0, 1, E_IO);
  const camC = interpolate(sube, [0, 1], [834, 330]);
  const camS = interpolate(sube, [0, 1], [1, 0.55]);
  const salida = tw(f, 100, 112, 0, 1, E_IN);
  const ancho = tw(f, 0, 30, 86, 106);
  const tomaO = 1 - tw(f, 34, 44, 0, 1);
  const blancoO = Math.max(1 - mascara, tw(f, 34, 44, 0, 1));
  const letra: CSSProperties = { fontFamily: 'Mona', fontWeight: 900, fontSize: 224, lineHeight: 1, letterSpacing: '-0.03em', fontVariationSettings: `"wdth" ${ancho}`, whiteSpace: 'nowrap', textAlign: 'center', width: 1080, position: 'absolute', left: 0, top: 834 - 112 };
  return (
    <AbsoluteFill>
      <Fondo />
      {tomaO > 0 && (
        <AbsoluteFill style={{ overflow: 'hidden', isolation: 'isolate', opacity: tomaO }}>
          <OffthreadVideo src={staticFile('t11/v/a.mp4')} muted style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${1.3 + (f - 30) * 0.004})` }} />
          <AbsoluteFill style={{ background: '#000', mixBlendMode: 'multiply', opacity: mascara }}>
            <div style={{ ...letra, color: '#fff' }}>CAMINA</div>
          </AbsoluteFill>
          <div style={{ ...letra, color: 'transparent', WebkitTextStroke: `3px rgba(255,255,255,${0.55 * mascara})` }}>CAMINA</div>
        </AbsoluteFill>
      )}
      <div style={{ ...letra, top: camC - 112, transform: `scale(${camS})`, color: '#fff', opacity: blancoO * (1 - salida), textShadow: '0 10px 60px rgba(0,0,0,0.45)', filter: `blur(${tw(f, 100, 112, 0, 16, E_IN)}px)` }}>CAMINA</div>
      {f >= 26 && f < 112 && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: interpolate(sube, [0, 1], [975, 420]), textAlign: 'center', fontFamily: 'Mona', fontWeight: 900, fontSize: interpolate(sube, [0, 1], [210, 116]), lineHeight: 1, letterSpacing: '-0.03em', color: MENTA, fontVariationSettings: `"wdth" ${tw(f, 26, 40, 75, 106)}`, transform: `scale(${tw(f, 26, 34, 1.35, 1)})`, filter: `blur(${tw(f, 26, 32, 14, 0) + tw(f, 100, 112, 0, 16, E_IN)}px)`, opacity: tw(f, 26, 29, 0, 1) * (1 - salida) }}>
          Y GANA
        </div>
      )}
      <PalabraG f={f} t={50} fin={76} y={690} size={190} w0={70} w1={116} sale={3}>
        PREMIOS
      </PalabraG>
      <PalabraG f={f} t={76} fin={112} y={700} size={136} w0={68} w1={90} color={MENTA}>
        DESCUENTOS
      </PalabraG>
      {f >= 52 && f < 112 && (
        <div style={{ position: 'absolute', left: 60, right: 60, top: 900, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 700, fontSize: 46, letterSpacing: '0.02em', color: 'rgba(255,255,255,0.78)', opacity: tw(f, 52, 62, 0, 1) * tw(f, 106, 112, 1, 0, E_IN), transform: `translateY(${tw(f, 52, 66, 24, 0)}px)` }}>solo por caminar</div>
      )}
      {PREMIOS.map((p, i) => {
        if (f < p.t || f >= 112) return null;
        const k = f - p.t;
        const s = tw(k, 0, 14, 0, 1, E_BACK) * (1 - salida);
        const flota = Math.sin((f + i * 20) / 14) * 8;
        return (
          <div key={p.nombre} style={{ position: 'absolute', left: p.x - 200, top: p.y - 200 + flota, width: 400, transform: `scale(${s})`, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ width: 340, height: 340, borderRadius: '50%', overflow: 'hidden', boxShadow: `0 0 0 8px ${MENTA}, 0 30px 80px rgba(0,0,0,0.6)` }}>
              <Img src={staticFile(p.img)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.12 - k * 0.002})` }} />
            </div>
            <div style={{ position: 'relative', marginTop: -30, padding: '12px 30px 10px', borderRadius: 99, background: MENTA, color: '#0B1F17', fontFamily: 'Mona', fontWeight: 900, fontSize: 38, lineHeight: 1, fontVariationSettings: '"wdth" 110', letterSpacing: '0.04em', boxShadow: '0 0 0 6px #030305' }}>{p.tag}</div>
            <div style={{ marginTop: 18, fontFamily: 'Jakarta', fontWeight: 800, fontSize: 40, color: '#fff' }}>{p.nombre}</div>
            <div style={{ marginTop: 2, fontFamily: 'Jakarta', fontWeight: 500, fontSize: 32, color: 'rgba(255,255,255,0.6)' }}>{p.local}</div>
          </div>
        );
      })}
      {/* descuento: Combo Camina de Hey Bubble! */}
      {f >= 78 && f < 112 && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1570, display: 'flex', justifyContent: 'center', transform: `scale(${tw(f, 78, 92, 0, 1, E_BACK) * (1 - salida)})` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 22, padding: '14px 40px 14px 14px', borderRadius: 99, background: 'rgba(98,240,182,0.12)', border: `3px solid ${MENTA}` }}>
            <Img src={staticFile('t11/img/p-bubble.jpg')} style={{ width: 96, height: 96, borderRadius: 48, objectFit: 'cover' }} />
            <div style={{ fontFamily: 'Mona', fontWeight: 900, fontSize: 70, color: MENTA, fontVariationSettings: '"wdth" 108', lineHeight: 1 }}>Bs 35</div>
            <div style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: 36, color: '#fff', lineHeight: 1.15 }}>
              Combo Camina
              <br />
              <span style={{ color: 'rgba(255,255,255,0.6)', fontWeight: 500, fontSize: 30 }}>Hey Bubble!</span>
            </div>
          </div>
        </div>
      )}
      <Grano />
    </AbsoluteFill>
  );
};

const PalabraG = ({ f, t, fin, children, size = 200, color = '#fff', y, w0 = 75, w1 = 112, sale = 6 }: { f: number; t: number; fin: number; children: ReactNode; size?: number; color?: string; y: number; w0?: number; w1?: number; sale?: number }) => {
  if (f < t || f >= fin) return null;
  const k = f - t;
  const s = tw(k, 0, 9, 1.25, 1) * interpolate(f, [t, fin], [1, 1.04]);
  const blur = tw(k, 0, 6, 16, 0) + tw(f, fin - sale, fin, 0, 18, E_IN);
  const o = tw(k, 0, 3, 0, 1) * tw(f, fin - sale, fin, 1, 0, E_IN);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', fontFamily: 'Mona', fontWeight: 900, fontSize: size, lineHeight: 0.9, letterSpacing: '-0.02em', fontVariationSettings: `"wdth" ${tw(k, 0, 14, w0, w1)}`, color, whiteSpace: 'nowrap', transform: `scale(${s})`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined, opacity: o }}>
      {children}
    </div>
  );
};

// ---------- LOCALES girando en círculo (14,5-18,0 s) ----------
const EXTERIOR = ['galera', 'ulu', 'bubble', 'frip', 'pitza', 'mush', 'burger', 'kava', 'chacha', 'viena', 'sabor', 'billar'];
const INTERIOR = ['luz', 'bloom', 'viv', 'elite', 'canch', 'army', 'bros'];
const EXT_PNG = new Set(['galera', 'bubble', 'canch']);
const src = (k: string) => staticFile(`t13/logo/${k}.${EXT_PNG.has(k) ? 'png' : 'jpg'}`);
const OC = { x: 540, y: 1130 };
export const DUR_LOC = 105;

const Locales = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const absorbe = tw(f, 88, 102, 0, 1, E_IN);
  const centro = spring({ frame: f, fps, config: { damping: 12, mass: 0.6 } });
  const latido = 1 + 0.035 * Math.exp(-((f - 3) % 15) / 4) * (f >= 3 ? 1 : 0);
  const titO = tw(f, 82, 92, 1, 0, E_IN);
  const anillo = (r: number, d0: number) => {
    const p = tw(f, d0, d0 + 18, 0, 1, E_IO);
    const C = 2 * Math.PI * r;
    return <circle cx={OC.x} cy={OC.y} r={r * (1 - absorbe)} fill="none" stroke={MENTA} strokeOpacity={0.28} strokeWidth={3} strokeDasharray={`${C * p} ${C}`} transform={`rotate(-90 ${OC.x} ${OC.y})`} />;
  };
  const orbita = (lista: string[], r: number, d: number, vel: number, t0: number) =>
    lista.map((k, i) => {
      const s = spring({ frame: f - t0 - i * 1.5, fps, config: { damping: 11, mass: 0.5 } });
      const a = ((i / lista.length) * 360 + f * vel - 90) * (Math.PI / 180);
      const rr = r * (0.35 + 0.65 * s) * (1 - absorbe);
      const x = OC.x + Math.cos(a) * rr;
      const y = OC.y + Math.sin(a) * rr;
      return (
        <div key={k} style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, width: d, height: d, borderRadius: '50%', overflow: 'hidden', background: '#fff', transform: `scale(${s * (1 - absorbe * 0.9)})`, boxShadow: `0 0 0 4px rgba(98,240,182,0.55), 0 18px 40px rgba(0,0,0,0.6)` }}>
          <Img src={src(k)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
      );
    });
  return (
    <AbsoluteFill>
      <Fondo />
      <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
        {anillo(232, 2)}
        {anillo(400, 6)}
      </svg>
      {orbita(INTERIOR, 232, 116, -0.75, 10)}
      {orbita(EXTERIOR, 400, 150, 0.5, 4)}
      <div style={{ position: 'absolute', left: OC.x - 118, top: OC.y - 118, width: 236, height: 236, transform: `scale(${centro * latido * (1 + 0.25 * absorbe) * (1 - tw(f, 100, 105, 0, 1, E_IN))})` }}>
        <Img src={staticFile('marca/logo-solo-morado.png')} style={{ width: '100%', height: '100%', borderRadius: '50%', boxShadow: '0 0 0 6px rgba(98,240,182,0.9), 0 0 120px rgba(110,70,230,0.55)' }} />
      </div>
      <div style={{ opacity: titO }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 250, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 700, fontSize: 44, letterSpacing: '0.32em', color: 'rgba(255,255,255,0.75)', opacity: tw(f, 2, 12, 0, 1), transform: `translateY(${tw(f, 2, 16, 24, 0)}px)` }}>CANJEA EN</div>
        <PalabraG f={f} t={4} fin={200} y={335} size={122} w0={72} w1={104}>
          TUS LOCALES
        </PalabraG>
        <PalabraG f={f} t={8} fin={200} y={455} size={122} w0={72} w1={104} color={MENTA}>
          FAVORITOS
        </PalabraG>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1640, textAlign: 'center', fontFamily: 'Mona', fontWeight: 900, fontSize: 64, letterSpacing: '0.02em', fontVariationSettings: `"wdth" ${tw(f, 40, 54, 80, 110)}`, color: '#fff', opacity: tw(f, 40, 48, 0, 1), transform: `scale(${tw(f, 40, 50, 1.25, 1)})`, filter: `blur(${tw(f, 40, 46, 12, 0)}px)` }}>
          Y MUCHOS MÁS
        </div>
      </div>
      <Grano />
    </AbsoluteFill>
  );
};

// ---------- MONTAJE COMPLETO ----------
// Cierre: «Premios y descuentos» sin la ciudad (tapa la línea de v8 con el fondo y la escribe de nuevo).
const LemaSinCiudad = () => {
  const f = useCurrentFrame(); // 0 = cuadro 1200
  const t = 6;
  return (
    <AbsoluteFill>
      <Img src={staticFile('t13/franja.png')} style={{ position: 'absolute', left: 0, top: 1160, width: 1080, height: 100, WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, #000 18%, #000 82%, transparent 100%)' }} />
      <div style={{ position: 'absolute', left: 60, right: 60, top: 1170, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 500, fontSize: 42, letterSpacing: '0.02em', color: LILA, opacity: tw(f, t, t + 10, 0, 1), transform: `translateY(${tw(f, t, t + 14, 24, 0)}px)` }}>Premios y descuentos</div>
    </AbsoluteFill>
  );
};

export const TrailerV15 = () => (
  <AbsoluteFill style={{ background: '#000' }}>
    <Sequence from={0} durationInFrames={210}>
      <Inicio />
    </Sequence>
    <Sequence from={210} durationInFrames={150}>
      <OffthreadVideo src={staticFile('t11/v8.mp4')} muted trimBefore={210} />
    </Sequence>
    <Sequence from={360} durationInFrames={82}>
      <Gancho />
    </Sequence>
    <Sequence from={435} durationInFrames={DUR_LOC}>
      <Locales />
    </Sequence>
    <Sequence from={540} durationInFrames={750}>
      <OffthreadVideo src={staticFile('t11/v8.mp4')} muted trimBefore={480} />
    </Sequence>
    {/* canje regrabado con La Galera (antes Fripap's) */}
    <Sequence from={570} durationInFrames={240}>
      <Fondo />
      <Canje />
      <Grano />
    </Sequence>
    <Sequence from={1200} durationInFrames={90}>
      <LemaSinCiudad />
    </Sequence>
  </AbsoluteFill>
);
