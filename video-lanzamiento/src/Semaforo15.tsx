import { AbsoluteFill, Audio, Img, interpolate, useCurrentFrame } from 'remotion';
import grids from './ledGrids.json';
import { Baifo, Chip, cl, Display, E_IO, FONDO, MENTA, miles, S, sp, Tiendas, Titular, tw } from './kit15';

// CAMINA · reel de 15 s «Esta es tu señal» (semáforo peatonal).
// «Si estabas esperando una señal…» con el muñequito rojo (Baifo quieto, en luces LED). Cambia a verde: Baifo camina
// y el contador de pasos sube; cada 1.000 pasos sale una moneda (+1 Punto). A los 16.000 pasos el LED se vuelve
// Macarons de Ulu (16 Puntos, gratis); a los 18.000, las 2 limonadas de Hey Bubble! a Bs 35 (18 Puntos).
// El LED dibuja el logo, «Cada paso cuenta», «Camina y gana», tiendas y golpe final.
// Música: Mixkit 1077 «Funky Triplets» desde el inicio, 117,45 BPM (un compás = 61,3 cuadros).

export const DUR_SEMAFORO = 450;
const BT = (60 / 117.45) * 30;
const K = (k: number) => Math.round(BT * k);
export const VERDE = K(4); // 61: cambia a verde con el primer golpe fuerte
const MON = [K(6), K(8), K(10)]; // 1.000, 2.000, 3.000 pasos
const MAC = K(12); // 184
const HEY = K(16); // 245
const LOGO = K(20); // 306
const FIN = K(24); // 368
export const GOLPE = K(28); // 429

const N = grids.N;
const ROJO = '#FF4F45';
type Grid = number[][] | string[][];
// qué muestra el LED en cada momento
const ESCENAS: { f: number; g: keyof typeof grids; color: string; foto?: string }[] = [
  { f: -99, g: 'quieto', color: ROJO },
  { f: VERDE, g: 'camina', color: MENTA },
  { f: MAC, g: 'mac', color: '', foto: 'mac.jpg' },
  { f: HEY, g: 'hey', color: '', foto: 'hey.jpg' },
  { f: LOGO, g: 'logo', color: MENTA },
];
const DIS = 9; // cuadros que tarda el LED en cambiar de imagen (barrido diagonal)

const colorDe = (e: (typeof ESCENAS)[number], i: number, j: number) => {
  const gr = grids[e.g] as Grid;
  const v = gr[i][j];
  if (typeof v === 'string') return v;
  return v ? e.color : null;
};

const Led = ({ f, lado }: { f: number; lado: number }) => {
  let k = 0;
  for (let i = 0; i < ESCENAS.length; i++) if (f >= ESCENAS[i].f) k = i;
  const act = ESCENAS[k];
  const prev = ESCENAS[Math.max(0, k - 1)];
  const paso = lado / N;
  const r = paso * 0.4;
  // Baifo verde: se mueve un punto arriba y abajo con cada tiempo (como el muñequito del semáforo)
  const bob = act.g === 'camina' ? (Math.floor((f - VERDE) / BT) % 2 === 0 ? 0 : -1) : 0;
  const dots: { x: number; y: number; c: string | null }[] = [];
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const d = (i + j) / (2 * N); // barrido en diagonal
      const listo = f - act.f >= d * DIS;
      const e = listo ? act : prev;
      const ii = e.g === 'camina' ? i - bob : i;
      const c = ii >= 0 && ii < N ? colorDe(e, ii, j) : null;
      dots.push({ x: j * paso + paso / 2, y: i * paso + paso / 2, c });
    }
  }
  // la foto real aparece encima del LED cuando ya está dibujado
  const foto = act.foto ? tw(f, act.f + DIS + 3, act.f + DIS + 14, 0, 1, E_IO) : 0;
  const parpadeo = act.g === 'quieto' ? 1 : 1;
  return (
    <div style={{ position: 'relative', width: lado, height: lado }}>
      <svg width={lado} height={lado} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <filter id="brillo" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={paso * 0.55} />
          </filter>
        </defs>
        {dots.map((d, i) => (
          <circle key={`o${i}`} cx={d.x} cy={d.y} r={r} fill={d.c ? d.c : '#21192F'} opacity={d.c ? parpadeo : 1} />
        ))}
        <g filter="url(#brillo)" opacity={0.85}>
          {dots.map((d, i) => (d.c ? <circle key={`g${i}`} cx={d.x} cy={d.y} r={r * 1.15} fill={d.c} /> : null))}
        </g>
      </svg>
      {act.foto && foto > 0 && (
        <div style={{ position: 'absolute', inset: -2, borderRadius: 18, overflow: 'hidden', opacity: foto }}>
          <Img src={S(act.foto)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.08 - 0.06 * foto})` }} />
          {/* rejilla de puntos encima, suave, para que siga pareciendo una pantalla del semáforo */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: `radial-gradient(circle at center, rgba(0,0,0,0) ${r * 0.9}px, rgba(10,6,18,0.55) ${r * 1.25}px)`,
              backgroundSize: `${paso}px ${paso}px`,
              opacity: 1 - foto * 0.75,
            }}
          />
        </div>
      )}
    </div>
  );
};

// pasos del contador: 0 → 3.000 (monedas), carrera a 16.000 (macarons), sube a 18.000 (limonadas)
const pasosEn = (f: number) => {
  if (f < VERDE) return 0;
  if (f < MON[2]) return interpolate(f, [VERDE, MON[0], MON[1], MON[2]], [0, 1000, 2000, 3000], cl);
  if (f < MAC) return interpolate(f, [MON[2] + 6, MAC], [3000, 16000], { ...cl, easing: (x) => x * x * (3 - 2 * x) });
  if (f < HEY) return interpolate(f, [HEY - 24, HEY], [16000, 18000], cl);
  return 18000;
};

const Monedas = ({ f }: { f: number }) => (
  <>
    {MON.map((m, i) => {
      const s = f - m;
      if (s < 0 || s > 34) return null;
      const lado = i % 2 === 0 ? 1 : -1;
      const x = 540 + lado * (330 + s * 3);
      const y = 1010 - s * 9 + s * s * 0.12;
      const e = sp(s, 10, 0.4);
      const op = tw(s, 22, 34, 1, 0);
      return (
        <div key={i} style={{ position: 'absolute', left: x - 70, top: y - 70, width: 140, opacity: op, transform: `scale(${e})`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <Img src={S('moneda.png')} style={{ width: 110, height: 110, filter: 'drop-shadow(0 0 18px rgba(98,240,182,0.6))' }} />
          <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 34, color: MENTA, whiteSpace: 'nowrap' }}>+1 Punto</span>
        </div>
      );
    })}
  </>
);

export const Semaforo15 = ({ audio = true }: { audio?: boolean }) => {
  const f = useCurrentFrame();
  const verde = f >= VERDE;
  const pasos = pasosEn(f);
  // al final el semáforo sube y se achica para dejar lugar al cierre
  const fin = tw(f, FIN, FIN + 14, 0, 1, E_IO);
  const escala = interpolate(fin, [0, 1], [1, 0.62]);
  const dy = interpolate(fin, [0, 1], [0, -250]);
  const golpe = f >= GOLPE ? Math.exp(-(f - GOLPE) / 8) : 0;
  const cambioVerde = f >= VERDE ? Math.exp(-(f - VERDE) / 7) : 0;
  const premio = f >= MAC && f < LOGO ? (f < HEY ? 0 : 1) : -1;
  const chipE = premio >= 0 ? sp(f - (premio === 0 ? MAC : HEY) - DIS - 8, 12, 0.5) : 0;
  const luz = verde ? 'rgba(98,240,182,' : 'rgba(255,79,69,';
  return (
    <AbsoluteFill style={{ background: FONDO, overflow: 'hidden' }}>
      {audio && <Audio src={S('mezcla-semaforo.wav')} />}
      {/* resplandor del semáforo sobre la noche */}
      <AbsoluteFill style={{ background: `radial-gradient(48% 30% at 50% ${44 + dy / 19.2}%, ${luz}${0.16 + 0.2 * cambioVerde + 0.25 * golpe}) 0%, ${luz}0.04) 55%, rgba(22,16,31,0) 80%)` }} />
      {/* rayas del paso de cebra, abajo, en perspectiva */}
      <div style={{ position: 'absolute', left: -200, right: -200, top: 1330, height: 700, perspective: 900, opacity: 0.5 * (1 - fin * 0.6) }}>
        <div style={{ position: 'absolute', inset: 0, transform: 'rotateX(62deg)', transformOrigin: '50% 0%', display: 'flex', justifyContent: 'center', gap: 70 }}>
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} style={{ width: 90, height: '100%', background: 'linear-gradient(180deg, rgba(240,235,250,0.10), rgba(240,235,250,0.02))', borderRadius: 6 }} />
          ))}
        </div>
      </div>
      {/* textos */}
      <Titular f={f} en={4} sale={VERDE - 6} top={170} size={70}>
        Si estabas esperando
        <br />
        una señal…
      </Titular>
      <Titular f={f} en={VERDE + 2} sale={MON[0] + 18} top={250} size={78}>
        …esta es <span style={{ color: MENTA }}>tu señal.</span>
      </Titular>
      <Titular f={f} en={MON[0] + 26} sale={MAC - 6} top={262} size={68}>
        1.000 pasos = <span style={{ color: MENTA }}>1 Punto</span>
      </Titular>
      <Titular f={f} en={MAC + 4} sale={HEY - 6} top={262} size={68}>
        Premios <span style={{ color: MENTA }}>gratis</span>
      </Titular>
      <Titular f={f} en={HEY + 4} sale={LOGO - 6} top={262} size={68}>
        y <span style={{ color: MENTA }}>descuentos</span>
      </Titular>
      <Titular f={f} en={LOGO + 6} top={262} sale={FIN - 4} size={76}>
        Cada paso cuenta
      </Titular>
      {/* el semáforo */}
      <div style={{ position: 'absolute', left: 540 - 290, top: 400, width: 580, height: 840, transformOrigin: '50% 0%', transform: `translateY(${dy}px) scale(${escala * (1 + golpe * 0.04)})` }}>
        {/* visera */}
        <div style={{ position: 'absolute', left: 18, right: 18, top: -26, height: 70, borderRadius: '30px 30px 8px 8px', background: 'linear-gradient(180deg,#2A2238,#120E1A)' }} />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 46,
            background: 'linear-gradient(160deg,#241C33 0%,#120E1A 60%,#0D0A13 100%)',
            boxShadow: '0 50px 90px rgba(0,0,0,0.6), inset 0 0 0 3px rgba(255,255,255,0.06), inset 0 2px 0 rgba(255,255,255,0.08)',
          }}
        />
        <div style={{ position: 'absolute', left: 40, top: 40, width: 500, height: 500, borderRadius: 26, background: '#0A0710', boxShadow: 'inset 0 6px 20px rgba(0,0,0,0.9)' }} />
        <div style={{ position: 'absolute', left: 50, top: 50 }}>
          <Led f={f} lado={480} />
        </div>
        {/* contador */}
        <div style={{ position: 'absolute', left: 40, top: 575, width: 500, height: 190, borderRadius: 24, background: '#0A0710', boxShadow: 'inset 0 6px 20px rgba(0,0,0,0.9)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          {verde ? (
            <>
              <Display texto={miles(pasos)} alto={104} color={MENTA} celdas={5} />
              <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 26, letterSpacing: 6, color: 'rgba(98,240,182,0.7)' }}>PASOS</span>
            </>
          ) : (
            <>
              <Display texto="--" alto={104} color={ROJO} celdas={2} />
              <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 26, letterSpacing: 6, color: 'rgba(255,79,69,0.7)' }}>ESPERA</span>
            </>
          )}
        </div>
        {/* tornillos */}
        {[
          [24, 24],
          [534, 24],
          [24, 794],
          [534, 794],
        ].map(([x, y], i) => (
          <div key={i} style={{ position: 'absolute', left: x, top: y, width: 22, height: 22, borderRadius: 99, background: 'radial-gradient(circle at 35% 35%,#4A3E5E,#18121F)' }} />
        ))}
        {/* chip del premio sobre el LED */}
        {premio >= 0 && (
          <div style={{ position: 'absolute', left: 50, right: 50, top: 470, display: 'flex', justifyContent: 'center', gap: 14, opacity: Math.min(1, chipE * 1.5), transform: `translateY(${(1 - chipE) * 30}px)` }}>
            {premio === 0 ? (
              <>
                <Chip bg={MENTA}>GRATIS</Chip>
                <Chip bg="rgba(10,6,18,0.85)" color="#fff" style={{ boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.2)' }}>
                  Macarons · Ulu
                </Chip>
              </>
            ) : (
              <>
                <Chip bg="#C9ADF5">A Bs 35</Chip>
                <Chip bg="rgba(10,6,18,0.85)" color="#fff" style={{ boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.2)' }}>
                  Hey Bubble!
                </Chip>
              </>
            )}
          </div>
        )}
      </div>
      <Monedas f={f} />
      {/* Baifo de verdad espera al costado y se va caminando cuando cambia a verde */}
      {f < VERDE + 90 && (
        <Baifo
          pose={verde ? '3d-camina.png' : '3d-saluda.png'}
          cx={verde ? 190 + (f - VERDE) * 11 : 190}
          base={1520}
          alto={330}
          style={{ transform: `translateY(${verde ? -Math.abs(Math.sin(((f - VERDE) / BT) * Math.PI)) * 18 : (1 - sp(f - 10, 13)) * 420}px)` }}
        />
      )}
      {/* cierre */}
      {f >= FIN + 8 && (
        <>
          <Titular f={f} en={FIN + 8} top={890} size={84}>
            Cada paso cuenta
          </Titular>
          <Titular f={f} en={FIN + 14} top={990} size={84} color={MENTA}>
            Camina y gana
          </Titular>
          <Tiendas f={f} en={FIN + 22} top={1150} />
        </>
      )}
      {/* golpe final: destello */}
      {golpe > 0 && <AbsoluteFill style={{ background: `rgba(98,240,182,${golpe * 0.18})` }} />}
    </AbsoluteFill>
  );
};

