import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, Audio, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { IconoApple, IconoPlay } from './Lanzamiento';
import './marca';
import {
  CORTE,
  estado,
  FD_TARJETA,
  GANCHO,
  GIRO_PASOS,
  MONEDAS,
  PAGINAS_F,
  PRECIOS,
  PRODUCTOS,
  tiles,
  VUELVE,
  type Fila,
} from './t15datos';

// CAMINA · tráiler de 15 s para reels: «Aquí sí se paga con pasos».
// Idea: un tablero de letras que giran (como el de una terminal) muestra precios… en pasos.
// Gancho: «AQUÍ NO SE PAGA CON PLATA» → gira a «AQUÍ SÍ SE PAGA CON PASOS» mientras Baifo lo lee sin entender.
// Golpe de la música: premios reales (Macarons de Ulu, 2 salteñas de La Galera, 2 limonadas de Hey Bubble! a Bs 35)
// con su precio en pasos; 1.000 pasos = 1 Punto; la música se corta, Baifo se congela y el tablero dice
// «CADA PASO CUENTA»; vuelve el golpe con el logo, «Camina y gana» y las tiendas.

const MENTA = '#62f0b6';
const LILA = '#C9ADF5';
const TXT = '#F0EBFA';
const FONDO = '#16101F';
const cl = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const E_OUT = Easing.bezier(0.16, 1, 0.3, 1);
const E_IO = Easing.bezier(0.65, 0, 0.35, 1);
const tw = (f: number, a: number, b: number, from: number, to: number, easing = E_OUT) => interpolate(f, [a, b], [from, to], { ...cl, easing });
const S = (k: string) => staticFile(`t15/${k}`);

// ---------- una casilla del tablero ----------
const Media = ({ ch, mitad, w, h, menta, oscuro = 0 }: { ch: string; mitad: 'arriba' | 'abajo'; w: number; h: number; menta: boolean; oscuro?: number }) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top: mitad === 'arriba' ? 0 : h / 2,
      width: w,
      height: h / 2,
      overflow: 'hidden',
      borderRadius: mitad === 'arriba' ? `${h * 0.09}px ${h * 0.09}px 0 0` : `0 0 ${h * 0.09}px ${h * 0.09}px`,
      background: mitad === 'arriba' ? 'linear-gradient(180deg,#2F2447 0%,#271D3C 100%)' : 'linear-gradient(180deg,#221934 0%,#1C142C 100%)',
    }}
  >
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: mitad === 'arriba' ? 0 : -h / 2,
        width: w,
        height: h,
        lineHeight: `${h}px`,
        textAlign: 'center',
        fontFamily: 'Mona',
        fontWeight: 800,
        fontStretch: '78%',
        fontVariationSettings: "'wdth' 78",
        fontSize: h * 0.74,
        color: menta ? MENTA : TXT,
        textShadow: menta ? '0 0 18px rgba(98,240,182,0.35)' : 'none',
      }}
    >
      {ch === ' ' ? '' : ch}
    </div>
    {oscuro > 0 && <div style={{ position: 'absolute', inset: 0, background: `rgba(0,0,0,${oscuro})` }} />}
  </div>
);

const Casilla = ({ x, y, w, h, t, f }: { x: number; y: number; w: number; h: number; t: ReturnType<typeof tiles>[number]; f: number }) => {
  const e = estado(t, f);
  const girando = e.p >= 0;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, filter: 'drop-shadow(0 10px 14px rgba(0,0,0,0.45))' }}>
      {/* fijas: arriba la nueva, abajo la vieja (mientras gira) */}
      <Media ch={girando ? e.a : e.de} mitad="arriba" w={w} h={h} menta={girando ? e.mA : e.mDe} />
      <Media ch={e.de} mitad="abajo" w={w} h={h} menta={e.mDe} oscuro={girando && e.p >= 0.5 ? 0.25 : 0} />
      {girando && e.p < 0.5 && (
        <div style={{ position: 'absolute', inset: 0, transformOrigin: '50% 50%', transform: `perspective(${h * 6}px) rotateX(${-180 * e.p}deg)` }}>
          <Media ch={e.de} mitad="arriba" w={w} h={h} menta={e.mDe} oscuro={e.p * 0.9} />
        </div>
      )}
      {girando && e.p >= 0.5 && (
        <div style={{ position: 'absolute', inset: 0, transformOrigin: '50% 50%', transform: `perspective(${h * 6}px) rotateX(${180 * (1 - e.p)}deg)` }}>
          <Media ch={e.a} mitad="abajo" w={w} h={h} menta={e.mA} oscuro={(1 - e.p) * 0.6} />
        </div>
      )}
      {/* bisagra */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: h / 2 - 1.5, height: 3, background: '#0D0916' }} />
      <div style={{ position: 'absolute', left: -1, top: h / 2 - 5, width: 4, height: 10, borderRadius: 2, background: '#3D3058' }} />
      <div style={{ position: 'absolute', right: -1, top: h / 2 - 5, width: 4, height: 10, borderRadius: 2, background: '#3D3058' }} />
    </div>
  );
};

const FilaTablero = ({ fila, y, w, h, gap, f }: { fila: Fila; y: number; w: number; h: number; gap: number; f: number }) => {
  const ts = tiles(fila);
  const ancho = fila.n * w + (fila.n - 1) * gap;
  const x0 = (1080 - ancho) / 2;
  return (
    <>
      {ts.map((t, i) => (
        <Casilla key={i} x={x0 + i * (w + gap)} y={y} w={w} h={h} t={t} f={f} />
      ))}
    </>
  );
};

// ---------- la tarjeta grande que gira como una paleta ----------
type Pagina = { tipo: 'vacia' } | { tipo: 'dorso' } | { tipo: 'foto'; p: (typeof PRODUCTOS)[number] } | { tipo: 'moneda' } | { tipo: 'logo' };
const PAGINAS: Pagina[] = [{ tipo: 'vacia' }, ...PRODUCTOS.map((p) => ({ tipo: 'foto' as const, p })), { tipo: 'moneda' }, { tipo: 'dorso' }, { tipo: 'logo' }];

const Chip = ({ children, bg, color = '#140d22', style }: { children: ReactNode; bg: string; color?: string; style?: CSSProperties }) => (
  <div style={{ padding: '10px 26px', borderRadius: 999, background: bg, color, fontFamily: 'Jakarta', fontWeight: 800, fontSize: 38, letterSpacing: 0.5, ...style }}>{children}</div>
);

const PaginaVista = ({ pg, w, h, f }: { pg: Pagina; w: number; h: number; f: number }) => {
  if (pg.tipo === 'vacia') {
    return <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,#2A2040 0%,#1D1530 100%)' }} />;
  }
  if (pg.tipo === 'dorso') {
    return <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(70% 70% at 50% 40%, #2C1170 0%, #200A52 60%, #180840 100%)' }} />;
  }
  if (pg.tipo === 'logo') {
    return <Img src={S('logo-solo-morado.png')} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />;
  }
  if (pg.tipo === 'moneda') {
    const ultimaM = MONEDAS.filter((m) => f >= m).pop();
    const sGiro = ultimaM === undefined ? 99 : f - ultimaM;
    const giro = sGiro < 12 ? Math.cos((sGiro / 12) * Math.PI * 2) : 1;
    const pulso = Math.max(0, ...MONEDAS.map((m) => (f >= m ? Math.exp(-(f - m) / 5) : 0)));
    const ultima = MONEDAS.filter((m) => f >= m).length;
    return (
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(60% 60% at 50% 50%, #3A2470 0%, #200A52 55%, #170A38 100%)' }}>
        <div
          style={{
            position: 'absolute',
            left: w / 2 - 170,
            top: h / 2 - 190,
            width: 340,
            height: 340,
            transform: `scale(${1 + pulso * 0.12}) scaleX(${Math.max(0.08, Math.abs(giro))})`,
            filter: `drop-shadow(0 0 ${30 + pulso * 50}px rgba(98,240,182,${0.35 + pulso * 0.4}))`,
          }}
        >
          <Img src={S('moneda.png')} style={{ width: '100%', height: '100%' }} />
        </div>
        {ultima > 0 && (
          <div style={{ position: 'absolute', left: 0, right: 0, top: h / 2 + 175, display: 'flex', justifyContent: 'center' }}>
            <Chip bg="rgba(98,240,182,0.14)" color={MENTA} style={{ boxShadow: `inset 0 0 0 2px rgba(98,240,182,0.5)`, transform: `scale(${1 + pulso * 0.15})` }}>
              +{ultima} {ultima === 1 ? 'Punto' : 'Puntos'}
            </Chip>
          </div>
        )}
      </div>
    );
  }
  const p = pg.p;
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#000' }}>
      <Img src={S(p.foto)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.02 + (f - p.f) * 0.0009})` }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '45%', background: 'linear-gradient(180deg,rgba(10,6,18,0) 0%,rgba(10,6,18,0.78) 100%)' }} />
      <div style={{ position: 'absolute', left: 30, top: 30 }}>
        <Chip bg={p.etiqueta === 'GRATIS' ? MENTA : LILA}>{p.etiqueta}</Chip>
      </div>
      <div style={{ position: 'absolute', left: 30, bottom: 28, display: 'flex', alignItems: 'center', gap: 20 }}>
        <div style={{ width: 96, height: 96, borderRadius: 999, overflow: 'hidden', background: '#fff', boxShadow: '0 0 0 4px rgba(255,255,255,0.9)' }}>
          <Img src={S(p.logo)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 46, color: '#fff', textShadow: '0 2px 12px rgba(0,0,0,0.5)' }}>{p.local}</span>
      </div>
    </div>
  );
};

const MitadTarjeta = ({ pg, w, h, f, mitad, oscuro = 0 }: { pg: Pagina; w: number; h: number; f: number; mitad: 'arriba' | 'abajo'; oscuro?: number }) => (
  <div style={{ position: 'absolute', left: 0, top: mitad === 'arriba' ? 0 : h / 2, width: w, height: h / 2, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: 0, top: mitad === 'arriba' ? 0 : -h / 2, width: w, height: h }}>
      <PaginaVista pg={pg} w={w} h={h} f={f} />
    </div>
    {oscuro > 0 && <div style={{ position: 'absolute', inset: 0, background: `rgba(0,0,0,${oscuro})` }} />}
  </div>
);

const Tarjeta = ({ f }: { f: number }) => {
  // tamaño: rectángulo para las fotos; al final se encoge a un círculo para el logo
  const fin = tw(f, CORTE + 4, VUELVE - 2, 0, 1, E_IO);
  const w = interpolate(fin, [0, 1], [880, 440]);
  const h = interpolate(fin, [0, 1], [620, 440]);
  const radio = interpolate(fin, [0, 1], [44, 220]);
  const yc = interpolate(fin, [0, 1], [610, 500]);
  // entra desde abajo antes del golpe
  const entra = tw(f, 84, 92, 0, 1);
  if (f < 84) return null;
  // página actual y giro
  let i = 0;
  for (let k = 0; k < PAGINAS_F.length; k++) if (f >= PAGINAS_F[k]) i = k + 1;
  const t0 = i > 0 ? PAGINAS_F[i - 1] : -999;
  const p = i > 0 ? (f - t0) / FD_TARJETA : 1;
  const girando = p >= 0 && p < 1;
  const de = PAGINAS[Math.max(0, i - 1)];
  const a = PAGINAS[i];
  const pe = girando ? Easing.bezier(0.45, 0, 0.55, 1)(p) : 1;
  const golpe = VUELVE <= f ? spring({ frame: f - VUELVE, fps: 30, config: { damping: 9, mass: 0.6 } }) : 1;
  return (
    <div
      style={{
        position: 'absolute',
        left: 540 - w / 2,
        top: yc - h / 2,
        width: w,
        height: h,
        borderRadius: radio,
        overflow: 'hidden',
        opacity: entra,
        transform: `translateY(${(1 - entra) * 260}px) scale(${(0.92 + 0.08 * entra) * (f >= VUELVE ? 0.85 + 0.15 * golpe : 1)})`,
        boxShadow: '0 40px 90px rgba(0,0,0,0.55), 0 0 0 2px rgba(255,255,255,0.07)',
      }}
    >
      {!girando ? (
        <PaginaVista pg={a} w={w} h={h} f={f} />
      ) : (
        <>
          <MitadTarjeta pg={a} w={w} h={h} f={f} mitad="arriba" />
          <MitadTarjeta pg={de} w={w} h={h} f={f} mitad="abajo" oscuro={pe >= 0.5 ? 0.3 : 0} />
          {pe < 0.5 ? (
            <div style={{ position: 'absolute', inset: 0, transformOrigin: '50% 50%', transform: `perspective(2600px) rotateX(${-180 * pe}deg)` }}>
              <MitadTarjeta pg={de} w={w} h={h} f={f} mitad="arriba" oscuro={pe * 1.1} />
            </div>
          ) : (
            <div style={{ position: 'absolute', inset: 0, transformOrigin: '50% 50%', transform: `perspective(2600px) rotateX(${180 * (1 - pe)}deg)` }}>
              <MitadTarjeta pg={a} w={w} h={h} f={f} mitad="abajo" oscuro={(1 - pe) * 0.7} />
            </div>
          )}
        </>
      )}
      {/* bisagra de la paleta */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: h / 2 - 2, height: 4, background: 'rgba(10,6,18,0.85)' }} />
    </div>
  );
};

// ---------- Baifo ----------
const Baifo = ({ f }: { f: number }) => {
  if (f < 12) return null;
  let src = '3d-confundido.png';
  let alto = 440;
  let cx = 540;
  let base = 1490;
  let dy = 0;
  let rot = 0;
  let sx = 1;
  let op = 1;
  if (f < GIRO_PASOS + 8) {
    // lee el tablero sin entender (entra desde abajo y se rasca la cabeza)
    const e = spring({ frame: f - 12, fps: 30, config: { damping: 13, mass: 0.7 } });
    dy = (1 - e) * 500;
    rot = Math.sin((f - 12) / 7) * 2.5;
  } else if (f < 87) {
    // ¡pasos! festeja
    src = '3d-festeja.png';
    const s = f - (GIRO_PASOS + 8);
    dy = -Math.abs(Math.sin((s / BEAT_F) * Math.PI)) * 60;
    sx = 1 + Math.max(0, 0.08 - s * 0.01);
  } else if (f < 90) {
    op = 0;
    src = '3d-camina.png';
  } else if (f < CORTE) {
    // camina por debajo de los precios, al ritmo
    src = '3d-camina.png';
    alto = 300;
    base = 1500;
    cx = interpolate(f, [90, CORTE], [230, 700], cl);
    const ph = (f - 90) / BEAT_F;
    dy = -Math.abs(Math.sin(ph * Math.PI)) * 22;
    rot = Math.sin(ph * Math.PI) * 3;
    const e = spring({ frame: f - 90, fps: 30, config: { damping: 12, mass: 0.5 } });
    sx = 0.6 + 0.4 * e;
  } else if (f < VUELVE) {
    // se corta la música: se congela y saluda
    src = '3d-saluda.png';
    alto = 300;
    base = 1500;
    cx = 700;
    const e = spring({ frame: f - CORTE, fps: 30, config: { damping: 8, mass: 0.4 } });
    sx = 0.9 + 0.1 * e;
  } else {
    // festeja junto al logo
    src = '3d-festeja.png';
    alto = 290;
    cx = 900;
    base = 730;
    const s = f - VUELVE;
    const e = spring({ frame: s, fps: 30, config: { damping: 10, mass: 0.5 } });
    sx = e;
    dy = -Math.abs(Math.sin((s / BEAT_F) * Math.PI)) * 40;
  }
  const relacion = src === '3d-festeja.png' ? 524 / 805 : src === '3d-saluda.png' ? 588 / 844 : src === '3d-camina.png' ? 577 / 853 : 581 / 851;
  const ancho = alto * relacion;
  return (
    <div
      style={{
        position: 'absolute',
        left: cx - ancho / 2,
        top: base - alto,
        width: ancho,
        height: alto,
        opacity: op,
        transformOrigin: '50% 100%',
        transform: `translateY(${dy}px) rotate(${rot}deg) scale(${sx})`,
        filter: 'drop-shadow(0 18px 24px rgba(0,0,0,0.5))',
      }}
    >
      <Img src={S(src)} style={{ width: '100%', height: '100%' }} />
    </div>
  );
};
const BEAT_F = (60 / 117.45) * 30;

// Monedas que salen de los pasos de Baifo hacia la moneda grande
const Monedas = ({ f }: { f: number }) => (
  <>
    {MONEDAS.map((m, i) => {
      const s0 = m - 12;
      if (f < s0 || f > m + 2) return null;
      const p = tw(f, s0, m, 0, 1, Easing.bezier(0.5, 0, 0.75, 0.6));
      const x0 = interpolate(s0, [90, CORTE], [230, 700], cl);
      const y0 = 1240;
      const x = interpolate(p, [0, 1], [x0, 540]);
      const y = interpolate(p, [0, 1], [y0, 600]) - Math.sin(p * Math.PI) * 180;
      const tam = interpolate(p, [0, 1], [70, 120]);
      return (
        <Img
          key={i}
          src={S('moneda.png')}
          style={{ position: 'absolute', left: x - tam / 2, top: y - tam / 2, width: tam, height: tam, opacity: f > m ? 0 : 1, filter: 'drop-shadow(0 0 16px rgba(98,240,182,0.6))' }}
        />
      );
    })}
  </>
);

// Chispas del golpe final alrededor del logo
const Chispas = ({ f }: { f: number }) => {
  const s = f - VUELVE;
  if (s < 0 || s > 26) return null;
  return (
    <>
      {Array.from({ length: 14 }).map((_, i) => {
        const ang = (i / 14) * Math.PI * 2 + 0.3;
        const r = 240 + s * 14 * (0.8 + (i % 3) * 0.15);
        const tam = i % 4 === 0 ? 46 : 26;
        const op = tw(s, 10, 26, 1, 0);
        const usaMoneda = i % 4 === 0;
        return usaMoneda ? (
          <Img key={i} src={S('moneda.png')} style={{ position: 'absolute', left: 540 + Math.cos(ang) * r - tam / 2, top: 500 + Math.sin(ang) * r - tam / 2, width: tam, height: tam, opacity: op }} />
        ) : (
          <div key={i} style={{ position: 'absolute', left: 540 + Math.cos(ang) * r - 6, top: 500 + Math.sin(ang) * r - 6, width: 12, height: 12, borderRadius: 99, background: MENTA, opacity: op, boxShadow: `0 0 14px ${MENTA}` }} />
        );
      })}
    </>
  );
};

const Tienda = ({ en, icono, nombre, f }: { en: number; icono: ReactNode; nombre: string; f: number }) => {
  const sp = spring({ frame: f - en, fps: 30, config: { damping: 14, mass: 0.6 } });
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '18px 34px 18px 28px',
        borderRadius: 26,
        background: 'rgba(255,255,255,0.06)',
        boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.3)',
        opacity: Math.min(1, sp * 1.5),
        transform: `translateY(${(1 - sp) * 40}px) scale(${0.85 + 0.15 * sp})`,
      }}
    >
      {icono}
      <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 40, color: '#fff' }}>{nombre}</span>
    </div>
  );
};

export const Trailer15 = ({ audio = true }: { audio?: boolean }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  // tablero del gancho: 3 filas de 9; sube y se va con el golpe
  const salidaGancho = tw(f, 84, 93, 0, 1, Easing.bezier(0.7, 0, 0.84, 0));
  // filas de precios: entran en el golpe
  const entraPrecios = tw(f, 86, 96, 0, 1);
  // golpe final: «Camina y gana» y tiendas
  const lema = spring({ frame: f - (VUELVE + 6), fps, config: { damping: 14, mass: 0.6 } });
  // brillo de fondo que late con los golpes
  const late = f >= 90 ? Math.exp(-((f - 90) % BEAT_F) / 6) : 0;
  const golpeFinal = f >= VUELVE ? Math.exp(-(f - VUELVE) / 10) : 0;
  return (
    <AbsoluteFill style={{ background: FONDO, overflow: 'hidden' }}>
      {audio && <Audio src={S('mezcla.wav')} />}
      <AbsoluteFill
        style={{
          background: `radial-gradient(70% 45% at 50% 32%, rgba(91,49,163,${0.32 + 0.1 * late * (f < CORTE ? 1 : 0) + 0.4 * golpeFinal}) 0%, rgba(32,10,82,0.25) 45%, rgba(22,16,31,0) 75%)`,
        }}
      />
      {/* gancho */}
      {f < 94 && (
        <div style={{ position: 'absolute', inset: 0, transform: `translateY(${-salidaGancho * 380}px) scale(${1 - 0.1 * salidaGancho})`, opacity: 1 - salidaGancho }}>
          {GANCHO.map((fila, i) => (
            <FilaTablero key={i} fila={fila} y={470 + i * 152} w={94} h={136} gap={8} f={f} />
          ))}
        </div>
      )}
      <Tarjeta f={f} />
      {/* precios */}
      {f >= 86 && (
        <div style={{ position: 'absolute', inset: 0, opacity: entraPrecios, transform: `translateY(${(1 - entraPrecios) * 80}px)` }}>
          {PRECIOS.map((fila, i) => (
            <FilaTablero key={i} fila={fila} y={952 + i * 120} w={70} h={106} gap={6} f={f} />
          ))}
        </div>
      )}
      <Monedas f={f} />
      <Baifo f={f} />
      <Chispas f={f} />
      {/* cierre */}
      {f >= VUELVE + 4 && (
        <>
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 748,
              textAlign: 'center',
              fontFamily: 'Mona',
              fontWeight: 800,
              fontSize: 92,
              letterSpacing: -1,
              color: MENTA,
              opacity: Math.min(1, lema * 1.4),
              transform: `translateY(${(1 - lema) * 40}px)`,
            }}
          >
            Camina y gana
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 1232, display: 'flex', justifyContent: 'center', gap: 26 }}>
            <Tienda f={f} en={VUELVE + 14} icono={<IconoApple />} nombre="App Store" />
            <Tienda f={f} en={VUELVE + 19} icono={<IconoPlay />} nombre="Google Play" />
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};

// Portada del reel (imagen fija 1080 × 1920; lo importante queda dentro del recorte 4:5 del perfil)
export const PortadaT15 = () => {
  const f = 60; // tablero ya dice «AQUÍ SÍ SE PAGA CON PASOS»
  const ts = GANCHO.map((fila) => ({ ...fila, cambios: fila.cambios.filter((c) => c.f < 80).map((c) => ({ ...c, f: c.f - 200 })) }));
  return (
    <AbsoluteFill style={{ background: FONDO, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(70% 45% at 50% 38%, rgba(91,49,163,0.42) 0%, rgba(32,10,82,0.25) 45%, rgba(22,16,31,0) 75%)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 330, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18 }}>
        <Img src={S('logo-solo-morado.png')} style={{ width: 86, height: 86, borderRadius: 999, boxShadow: '0 0 0 2px rgba(255,255,255,0.12)' }} />
        <Img src={S('nombre-camina-transparente.png')} style={{ height: 70 }} />
      </div>
      {ts.map((fila, i) => (
        <FilaTablero key={i} fila={fila} y={490 + i * 152} w={94} h={136} gap={8} f={f} />
      ))}
      <div style={{ position: 'absolute', left: 540 - 175, top: 960, width: 350, height: 538 }}>
        <Img src={S('3d-festeja.png')} style={{ width: '100%', height: '100%', filter: 'drop-shadow(0 18px 24px rgba(0,0,0,0.5))' }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1515, textAlign: 'center', fontFamily: 'Mona', fontWeight: 800, fontSize: 72, color: MENTA }}>Camina y gana</div>
    </AbsoluteFill>
  );
};
