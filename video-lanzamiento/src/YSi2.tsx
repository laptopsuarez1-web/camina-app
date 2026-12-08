import { loadFont } from '@remotion/fonts';
import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, Easing, Img, interpolate, random, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Audio, Video } from '@remotion/media';
import { C } from './marca';
import { IconoApple, IconoPlay } from './Lanzamiento';
import { bordes, FRASES, INTRO, MONTAJE, TARJETA, TOMAS, type Medio, type Toma } from './ysi2Datos';
export { DUR_YSI2 } from './ysi2Datos';

// CAMINA · «¿Y si cada paso contara?» v2 (8 dic). Vertical 1080 × 1920, 35 s, 30 fps.
// Misma idea y mismo ritmo que la v1 (un corte por tiempo de la música), pero:
// - imagen limpia: sin grano, rayas, polvo, tono sepia ni destellos (nada de «filtro viejo»); tomas en 4K y fotos en alta;
// - textos grandes que se escriben letra por letra (como un teclado) y quedan en pantalla hasta completar la pregunta;
// - pantallas de la app de hoy (datos de ejemplo) y todos los locales actuales en la tarjeta final.

loadFont({ family: 'Mono', url: staticFile('fonts/JetBrainsMono-Regular.ttf'), weight: '400' });
loadFont({ family: 'Serif', url: staticFile('fonts/newsreader-latin-600-normal.woff2'), weight: '600' });
loadFont({ family: 'Serif', url: staticFile('fonts/newsreader-latin-700-normal.woff2'), weight: '700' });

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const suave = Easing.bezier(0.4, 0, 0.2, 1);
const POR_LETRA = 1; // cuadros por letra al escribir

export const YSi2 = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: C.morado }}>
      <Sequence name="Logo con huellas" durationInFrames={INTRO}>
        <Intro />
      </Sequence>
      {TOMAS.map((x, i) => (
        <Sequence key={i} name={`${i} ${x.leyenda ?? (x.rafaga ? 'ráfaga' : x.medio?.src ?? '')}`} from={bordes[i]} durationInFrames={bordes[i + 1] - bordes[i]}>
          <TomaVista toma={x} i={i} />
        </Sequence>
      ))}
      <Frases />
      <Sequence name="Tarjeta: cada paso que das" from={INTRO + MONTAJE} durationInFrames={TARJETA}>
        <Tarjeta />
      </Sequence>
      <Sequence name="Cierre" from={INTRO + MONTAJE + TARJETA}>
        <Cierre />
      </Sequence>
      <Audio name="Música" src={staticFile('audio/ysi2-mezcla.wav')} />
    </AbsoluteFill>
  );
};

// ---------- Intro: huellas que suben, el logo y CAMINA que se escribe ----------
const SIMB = '\\/·#×+▮';
const LETRAS = 'CAMINA';
const PalabraArmada = ({ fr, dur = 16, size = 150 }: { fr: number; dur?: number; size?: number }) => {
  const visibles = Math.floor(interpolate(fr, [0, dur], [1, LETRAS.length], clamp));
  const armando = fr < dur + 4;
  return (
    <div style={{ display: 'flex', alignItems: 'center', fontFamily: 'Mona', fontWeight: 780, fontStretch: '118%', fontSize: size, letterSpacing: '0.08em', color: '#fff', lineHeight: 1 }}>
      {LETRAS.split('').map((l, i) => {
        if (i >= visibles) return null;
        const fija = (i / (LETRAS.length - 1)) * dur + 4;
        const ch = SIMB[Math.floor(random(`l${i}${Math.floor(fr / 2)}`) * SIMB.length)];
        return (
          <span key={i} style={{ position: 'relative', color: fr < fija ? 'transparent' : '#fff' }}>
            {l}
            {fr < fija && <span style={{ position: 'absolute', left: 0, right: 0, textAlign: 'center', color: C.verde }}>{ch}</span>}
          </span>
        );
      })}
      {armando && <span style={{ color: C.verde, marginLeft: '0.05em' }}>{'\\'}</span>}
    </div>
  );
};

const Intro = () => {
  const fr = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({ frame: fr - 40, fps, config: { damping: 13, mass: 0.7 } });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(80% 55% at 50% 42%, #2c1170, ${C.morado} 60%, #12052f)`, alignItems: 'center', justifyContent: 'center' }}>
      {[0, 1, 2, 3].map((k) => {
        const en = k * 9;
        const o = interpolate(fr, [en, en + 3, 40, 46], [0, 1, 1, 0], clamp);
        return <Img key={k} src={staticFile(k % 2 ? 'marca/pie-R-mint.png' : 'marca/pie-L-mint.png')} style={{ position: 'absolute', left: 540 + (k % 2 ? 46 : -46) - 40, top: 1500 - k * 170 - 70, width: 80, opacity: o }} />;
      })}
      <div style={{ position: 'absolute', top: 640, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Img src={staticFile('marca/logo-solo-morado.png')} style={{ width: 300, height: 300, borderRadius: '50%', transform: `scale(${logo})`, opacity: Math.min(1, logo * 2), boxShadow: '0 0 0 3px rgba(98,240,182,0.25), 0 0 120px rgba(110,70,230,0.55)' }} />
        <div style={{ marginTop: 60, height: 170 }}>{fr >= 44 && <PalabraArmada fr={fr - 44} />}</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- Una toma ----------
// Color natural y nítido: un poco más de contraste y color, nada de sepia ni grano.
const grade = 'contrast(1.06) saturate(1.1) brightness(1.01)';
const cubre: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' };

const esApp = (m?: Medio) => m?.tipo === 'app' || m?.tipo === 'appvid';

const MedioVista = ({ m }: { m: Medio }) => {
  if (m.tipo === 'video') return <Video src={staticFile(m.src)} trimBefore={m.desde ?? 0} muted objectFit="cover" style={{ ...cubre, filter: grade }} />;
  if (m.tipo === 'appvid') return <Video src={staticFile(m.src)} trimBefore={m.desde ?? 0} muted objectFit="cover" style={{ ...cubre, objectPosition: 'center top' }} />;
  if (m.tipo === 'app') return <Img src={staticFile(m.src)} style={{ ...cubre, objectPosition: 'center top' }} />;
  return <Img src={staticFile(m.src)} style={{ ...cubre, objectPosition: m.origen ?? 'center', filter: grade }} />;
};

// Pantalla de la app como tarjeta flotante (bordes redondeados) sobre el morado de la marca.
const Pantalla = ({ m, p, arriba }: { m: Medio; p: number; arriba: boolean }) => {
  const q = suave(Math.min(1, p));
  const w = m.alto ? 940 : 820;
  const h = m.alto ?? 1640;
  const mascara = m.alto ? 'none' : `linear-gradient(180deg, #000 0%, #000 ${arriba ? 80 : 66}%, transparent ${arriba ? 98 : 90}%)`;
  const top = m.alto ? 640 : arriba ? 560 : 200;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(90% 60% at 50% 45%, #2a1068, ${C.morado} 55%, #0e0426)` }}>
      <div
        style={{
          position: 'absolute',
          left: (1080 - w) / 2,
          top: top + 24 * (1 - q),
          width: w,
          height: h,
          borderRadius: 64,
          overflow: 'hidden',
          transform: `scale(${1.0 + 0.025 * q})`,
          transformOrigin: '50% 0%',
          boxShadow: '0 0 0 3px rgba(255,255,255,0.10), 0 40px 120px rgba(0,0,0,0.55)',
          background: '#16122a',
          WebkitMaskImage: mascara,
          maskImage: mascara,
        }}
      >
        <MedioVista m={m} />
      </div>
    </AbsoluteFill>
  );
};

const frasePara = (i: number) => FRASES.find((f) => i >= f.desde && i <= f.hasta);

const TomaVista = ({ toma, i: n }: { toma: Toma; i: number }) => {
  const fr = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const p = fr / durationInFrames;
  const q = suave(Math.min(1, p));
  const tipoMov = Math.floor(random(`cam${n}`) * 5);
  const camara = [
    `scale(${1.02 + 0.06 * q})`,
    `scale(${1.08 - 0.06 * q})`,
    `scale(1.08) translateX(${2 - 4 * q}%)`,
    `scale(1.08) translateX(${-2 + 4 * q}%)`,
    `scale(1.08) translateY(${1.6 - 3.2 * q}%)`,
  ][tipoMov];
  const m = toma.rafaga ? toma.rafaga[Math.min(toma.rafaga.length - 1, Math.floor(fr / (toma.cada ?? 5)))] : toma.medio;
  if (!m) return null;
  const conTexto = !!frasePara(n);
  if (esApp(m)) {
    return (
      <AbsoluteFill>
        <Pantalla m={m} p={p} arriba={conTexto} />
        {toma.leyenda && !conTexto && <Leyenda texto={toma.leyenda} y={1700} />}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#000' }}>
      <AbsoluteFill style={{ transform: camara }}>
        <MedioVista m={m} />
      </AbsoluteFill>
      {/* sombra suave en el centro para que las letras se lean sobre cualquier foto (sin caja) */}
      {conTexto && <AbsoluteFill style={{ background: 'radial-gradient(75% 30% at 50% 47%, rgba(8,4,20,0.55), rgba(8,4,20,0.25) 60%, rgba(8,4,20,0) 100%)' }} />}
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0) 72%, rgba(0,0,0,0.38) 100%)' }} />
      {toma.leyenda && <Leyenda texto={toma.leyenda} y={1560} />}
    </AbsoluteFill>
  );
};

// ---------- Frases que se escriben letra por letra ----------
// Cada palabra empieza en su toma y se escribe a 1 letra por cuadro, con un cursor menta que parpadea.
// La frase entera queda en pantalla hasta su última toma, así se lee completa.
export const letrasDe = () => {
  // tiempos de cada letra (para los clics de teclado de la banda sonora)
  const out: number[] = [];
  for (const f of FRASES) for (const l of f.lineas) for (const w of l) for (let k = 0; k < w.t.length; k++) if (w.t[k] !== ' ') out.push(bordes[w.toma] + (w.en ?? 0) + k * POR_LETRA);
  return out;
};

const Frases = () => {
  const fr = useCurrentFrame();
  const f = FRASES.find((x) => fr >= bordes[x.desde] && fr < bordes[x.hasta + 1]);
  if (!f) return null;
  const fin = bordes[f.hasta + 1];
  // cuál es la última palabra que ya empezó (para el cursor)
  const todas = f.lineas.flat();
  const inicio = (w: (typeof todas)[number]) => bordes[w.toma] + (w.en ?? 0);
  const activa = [...todas].reverse().find((w) => fr >= inicio(w));
  const escribiendo = activa && fr < inicio(activa) + activa.t.length * POR_LETRA + 1;
  const ultima = todas[todas.length - 1];
  const terminada = fr >= inicio(ultima) + ultima.t.length * POR_LETRA;
  const cursorVisible = !terminada && (escribiendo || Math.floor(fr / 7) % 2 === 0);
  const app = f.arriba;
  const tam = app ? 150 : 128;
  const tamVerde = app ? 180 : 176;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', alignItems: 'center', justifyContent: app ? 'flex-start' : 'center' }}>
      <div style={{ marginTop: app ? 120 : -40, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: app ? 0 : 6, opacity: interpolate(fr, [fin - 2, fin], [1, 1], clamp) }}>
        {f.lineas.map((linea, li) => {
          const empezada = linea.some((w) => fr >= inicio(w));
          if (!empezada) return null;
          return (
            <div key={li} style={{ display: 'flex', gap: Math.round(tam * 0.27), alignItems: 'baseline', whiteSpace: 'nowrap' }}>
              {linea.map((w, wi) => {
                const t0 = inicio(w);
                if (fr < t0) return null;
                const n = Math.min(w.t.length, Math.floor((fr - t0) / POR_LETRA) + 1);
                const verde = !!w.verde;
                const llegó = verde ? spring({ frame: fr - t0 - w.t.length * POR_LETRA, fps: 30, config: { damping: 12, mass: 0.6 } }) : 1;
                const estilo: CSSProperties = {
                  fontFamily: 'Serif',
                  fontWeight: verde ? 700 : 600,
                  fontSize: verde ? tamVerde : tam,
                  letterSpacing: '-0.015em',
                  lineHeight: 1.08,
                  color: verde ? C.verde : '#fff',
                  textShadow: verde
                    ? `0 0 ${18 + 30 * (1 - Math.min(1, llegó))}px rgba(98,240,182,0.45), 0 4px 30px rgba(0,0,0,0.55)`
                    : '0 2px 4px rgba(0,0,0,0.35), 0 6px 34px rgba(0,0,0,0.55)',
                  transform: verde ? `scale(${1 + 0.06 * (1 - Math.min(1, llegó))})` : undefined,
                  display: 'inline-block',
                };
                const esActiva = w === activa;
                return (
                  <span key={wi} style={estilo}>
                    {w.t.slice(0, n)}
                    {esActiva && cursorVisible && (
                      <span style={{ display: 'inline-block', width: '0.07em', height: '0.82em', marginLeft: '0.05em', transform: 'translateY(0.1em)', background: C.verde, borderRadius: 3, boxShadow: '0 0 14px rgba(98,240,182,0.7)' }} />
                    )}
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// Rótulo del lugar, como en la v1 (letra de máquina), más grande y legible.
const Leyenda = ({ texto, y }: { texto: string; y: number }) => {
  const fr = useCurrentFrame();
  const n = Math.floor(interpolate(fr, [2, 2 + texto.length * 0.5], [0, texto.length], clamp));
  if (n === 0) return null;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', fontFamily: 'Mono', fontSize: 34, letterSpacing: '0.02em', color: 'rgba(255,255,255,0.95)', textShadow: '0 2px 14px rgba(0,0,0,0.85)' }}>
      <span style={{ color: C.verde }}>{'\\ '}</span>
      {texto.slice(0, n)}
      <span style={{ color: C.verde }}>{' \\'}</span>
    </div>
  );
};

// ---------- Tarjeta: «Cada paso que das [locales] mueve a tu ciudad» ----------
// Todos los locales de Camina con su logo real (Army Box con su ícono de la app porque aún no subió logo).
export const LOCALES = [
  'fripaps.jpg', 'galera.png', 'heybubble.png', 'ulu.jpg', 'bloom.jpg', 'mush.jpg', 'chacha.jpg', 'kava.jpg', 'pitza.jpg', 'burgershop.jpg',
  'viena.jpg', 'sabor.jpg', 'viviana.jpg', 'luzdevida.jpg', 'elite.jpg', 'cancheritos.png', 'befit.jpg', 'bros.jpg', 'billar.jpg', 'armybox.jpg',
];
export const TARJETA_LOGO0 = 12; // primer logo
export const TARJETA_PASO = 5.5; // cuadros por logo
export const TARJETA_CAMINA = 126; // entra el logo de Camina (con la campana)

const Circulo = ({ src, tam, style }: { src: string; tam: number; style?: CSSProperties }) => (
  <div style={{ width: tam, height: tam, borderRadius: '50%', overflow: 'hidden', background: '#fff', boxShadow: '0 0 0 3px rgba(255,255,255,0.18), 0 14px 40px rgba(0,0,0,0.45)', ...style }}>
    <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
  </div>
);

const Tarjeta = () => {
  const fr = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const linea: CSSProperties = { fontFamily: 'Serif', fontWeight: 600, fontSize: 104, letterSpacing: '-0.015em', color: '#fff', textAlign: 'center', lineHeight: 1.05 };
  const txt = (s: string, en: number) => s.slice(0, Math.max(0, Math.min(s.length, Math.floor((fr - en) / POR_LETRA) + 1)));
  const l1 = 'Cada paso que das';
  const l2a = 'mueve a ';
  const l2b = 'tu ciudad';
  const EN2 = 26;
  const ciclo = Math.floor((fr - TARJETA_LOGO0) / TARJETA_PASO);
  const enCamina = fr >= TARJETA_CAMINA;
  const salida = interpolate(fr, [durationInFrames - 8, durationInFrames], [1, 0], clamp);
  const CX = 540;
  const CY = 980;
  const R = 318;
  const camina = spring({ frame: fr - TARJETA_CAMINA, fps, config: { damping: 12, mass: 0.7 } });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(80% 55% at 50% 50%, #2a1068, ${C.morado} 58%, #0e0426)`, opacity: salida }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 330, ...linea }}>{txt(l1, 0)}</div>
      {/* anillo: cada local, al pasar por el centro, queda en su lugar del círculo */}
      {LOCALES.map((src, i) => {
        const sale = TARJETA_LOGO0 + (i + 1) * TARJETA_PASO;
        const k = spring({ frame: fr - sale, fps, config: { damping: 14, mass: 0.6 } });
        if (fr < sale) return null;
        const a = -Math.PI / 2 + (i / LOCALES.length) * Math.PI * 2;
        const x = CX + Math.cos(a) * R * k;
        const y = CY + Math.sin(a) * R * k;
        const t = 220 - 122 * k;
        return <Circulo key={i} src={`ysi2/logos/${src}`} tam={t} style={{ position: 'absolute', left: x - t / 2, top: y - t / 2, opacity: Math.min(1, 0.3 + k) }} />;
      })}
      {/* centro: el local de turno, y al final el logo de Camina */}
      {!enCamina && ciclo >= 0 && ciclo < LOCALES.length && (
        <Circulo src={`ysi2/logos/${LOCALES[ciclo]}`} tam={220} style={{ position: 'absolute', left: CX - 110, top: CY - 110, transform: `scale(${interpolate(fr - TARJETA_LOGO0 - ciclo * TARJETA_PASO, [0, 3], [0.86, 1], clamp)})` }} />
      )}
      {enCamina && (
        <div style={{ position: 'absolute', left: CX - 130, top: CY - 130, width: 260, height: 260, transform: `scale(${0.5 + 0.5 * camina})`, opacity: Math.min(1, camina * 1.8) }}>
          <Img src={staticFile('marca/logo-solo-morado.png')} style={{ width: '100%', height: '100%', borderRadius: '50%', boxShadow: '0 0 0 4px rgba(98,240,182,0.55), 0 0 90px rgba(98,240,182,0.35)' }} />
        </div>
      )}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1440, ...linea }}>
        {txt(l2a, EN2)}
        <span style={{ color: C.verde, fontWeight: 700 }}>{fr >= EN2 + l2a.length ? txt(l2b, EN2 + l2a.length) : ''}</span>
      </div>
    </AbsoluteFill>
  );
};

// ---------- Cierre de marca ----------
const Tienda = ({ en, icono, nombre }: { en: number; icono: ReactNode; nombre: string }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sp = spring({ frame: f - en, fps, config: { damping: 14, mass: 0.6 } });
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '18px 34px 18px 26px', borderRadius: 26, background: 'rgba(255,255,255,0.06)', boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.32)', opacity: Math.min(1, sp * 1.5), transform: `translateY(${(1 - sp) * 40}px) scale(${0.85 + 0.15 * sp})` }}>
      {icono}
      <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left', color: '#fff' }}>
        <span style={{ fontFamily: 'Jakarta', fontWeight: 500, fontSize: 22, color: 'rgba(255,255,255,0.75)', lineHeight: 1.2 }}>Disponible en</span>
        <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 40, lineHeight: 1.1 }}>{nombre}</span>
      </div>
    </div>
  );
};

const Brillo = ({ f, desde }: { f: number; desde: number }) => {
  const p = interpolate(f, [desde, desde + 18], [-60, 160], clamp);
  if (p <= -60 || p >= 160) return null;
  return (
    <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: '-20%', bottom: '-20%', left: `${p}%`, width: '30%', transform: 'translateX(-50%) rotate(20deg)', background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)' }} />
    </div>
  );
};

const Entra = ({ en, children, style }: { en: number; children: ReactNode; style?: CSSProperties }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [en, en + 10], [0, 1], { ...clamp, easing: suave });
  return <div style={{ ...style, opacity: o, transform: `translateY(${(1 - o) * 26}px)` }}>{children}</div>;
};

const Cierre = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({ frame: f, fps, config: { damping: 13, mass: 0.8 } });
  const aro = interpolate(f, [0, 16], [0, 1], { ...clamp, easing: suave });
  const tam = 280;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(70% 45% at 50% 34%, rgba(42,16,104,1), ${C.negro} 80%)`, alignItems: 'center' }}>
      <div style={{ position: 'absolute', top: 330, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ position: 'relative', width: tam, height: tam, transform: `scale(${(0.45 + 0.55 * logo) * (1 + 0.012 * Math.sin(f / 18))})`, opacity: Math.min(1, logo * 1.6) }}>
          {aro < 1 && <div style={{ position: 'absolute', inset: -tam * 0.2, borderRadius: '50%', border: `${2 + 8 * (1 - aro)}px solid rgba(255,255,255,${0.45 * (1 - aro)})`, transform: `scale(${0.75 + 0.7 * aro})` }} />}
          <Img src={staticFile('marca/logo-solo-morado.png')} style={{ width: '100%', height: '100%', borderRadius: '50%', boxShadow: '0 0 0 3px rgba(98,240,182,0.3), 0 30px 100px rgba(0,0,0,0.55), 0 0 140px rgba(110,70,230,0.5)' }} />
          <Brillo f={f} desde={8} />
        </div>
        <Entra en={12} style={{ marginTop: 70 }}>
          <Img src={staticFile('marca/nombre-camina-transparente.png')} style={{ height: 150, filter: 'brightness(0) invert(1)' }} />
        </Entra>
        <Entra en={26} style={{ marginTop: 18, fontFamily: 'Mona', fontWeight: 780, fontStretch: '112%', fontSize: 84, color: C.verde, letterSpacing: '0.01em' }}>
          Camina y gana
        </Entra>
        <Entra en={50} style={{ marginTop: 80, fontFamily: 'Jakarta', fontWeight: 800, fontSize: 52, color: '#fff' }}>
          Descárgala gratis
        </Entra>
        <Entra en={54} style={{ marginTop: 6, fontFamily: 'Jakarta', fontWeight: 800, fontSize: 52, color: C.verde }}>
          desde el 15 de diciembre
        </Entra>
        <div style={{ display: 'flex', gap: 24, marginTop: 34 }}>
          <Tienda en={58} icono={<IconoApple />} nombre="App Store" />
          <Tienda en={64} icono={<IconoPlay />} nombre="Google Play" />
        </div>
        <Entra en={74} style={{ marginTop: 44, fontFamily: 'Jakarta', fontWeight: 800, fontSize: 44, color: C.gris }}>
          caminaapp.com
        </Entra>
      </div>
    </AbsoluteFill>
  );
};
