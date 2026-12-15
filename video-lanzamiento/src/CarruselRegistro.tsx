import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { BAIFO, MENTA, TXT } from './kit15';
import { IconoApple, IconoPlay } from './Lanzamiento';
import { IconoAndroid, Lupa } from './Registro30';
import './marca';

// Carrusel 1080 × 1350 «Así empiezas en Camina»: lo mismo que el video de 30 s, en láminas quietas.
// Pantallas reales del alta (grabadas de apps/mobile con datos de ejemplo, modo oscuro).
const R = (k: string) => staticFile(`registro/${k}`);
const PASOS = ['Descarga', 'Regístrate', 'Camina'];
export const LAMINAS_REGISTRO = 8;

const Fondo = ({ children }: { children: ReactNode }) => (
  <AbsoluteFill style={{ background: 'linear-gradient(180deg, #2c1a5c 0%, #1c1030 52%, #120a1e 100%)', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: -320, top: 60, width: 900, height: 900, borderRadius: 999, background: 'radial-gradient(circle, rgba(124,82,230,0.30), transparent 65%)' }} />
    <div style={{ position: 'absolute', right: -360, top: 700, width: 1000, height: 1000, borderRadius: 999, background: 'radial-gradient(circle, rgba(98,240,182,0.09), transparent 65%)' }} />
    {children}
  </AbsoluteFill>
);

const Barra = ({ paso }: { paso: number }) => (
  <div style={{ position: 'absolute', left: 70, right: 70, top: 64 }}>
    <div style={{ display: 'flex', gap: 16 }}>
      {PASOS.map((_, i) => (
        <div key={i} style={{ flex: 1, height: 10, borderRadius: 5, background: i <= paso ? MENTA : 'rgba(255,255,255,0.14)', boxShadow: i <= paso ? '0 0 14px rgba(98,240,182,0.5)' : undefined }} />
      ))}
    </div>
    <div style={{ display: 'flex', gap: 16, marginTop: 12 }}>
      {PASOS.map((p, i) => (
        <div key={p} style={{ flex: 1, fontFamily: 'Jakarta', fontWeight: 800, fontSize: 26, color: i === paso ? MENTA : i < paso ? 'rgba(240,235,250,0.75)' : 'rgba(240,235,250,0.35)' }}>{p}</div>
      ))}
    </div>
  </div>
);

const Encabezado = ({ paso, titulo, apoyo }: { paso: number; titulo: ReactNode; apoyo?: ReactNode }) => (
  <>
    <Barra paso={paso} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 160, textAlign: 'center' }}>
      <div style={{ display: 'inline-block', padding: '7px 24px', borderRadius: 999, background: MENTA, color: '#12281F', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 28, letterSpacing: 2 }}>PASO {paso + 1}</div>
      <div style={{ fontFamily: 'Mona', fontWeight: 800, fontSize: 78, letterSpacing: -1.5, color: '#fff', marginTop: 8, lineHeight: 1.05 }}>{titulo}</div>
      {apoyo && <div style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: 36, color: TXT, marginTop: 14, opacity: 0.9 }}>{apoyo}</div>}
    </div>
  </>
);

// Teléfono con una pantalla real; `recorte` muestra solo la parte de arriba (la lámina corta el teléfono abajo).
const Telefono = ({ src, cx, top, ancho, style }: { src: string; cx: number; top: number; ancho: number; style?: CSSProperties }) => {
  const borde = Math.round(ancho * 0.032);
  const sw = ancho - borde * 2;
  const sh = (sw * 1950) / 900;
  return (
    <div style={{ position: 'absolute', left: cx - ancho / 2, top, width: ancho, height: sh + borde * 2, borderRadius: ancho * 0.13, background: '#07050B', boxShadow: '0 60px 120px rgba(0,0,0,0.6), inset 0 0 0 3px #2E2838, 0 0 0 2px rgba(255,255,255,0.07)', ...style }}>
      <div style={{ position: 'absolute', left: borde, top: borde, width: sw, height: sh, borderRadius: ancho * 0.13 - borde, overflow: 'hidden' }}>
        <Img src={R(src)} style={{ width: sw, height: sh }} />
      </div>
    </div>
  );
};

const Tiendas = ({ top, size = 40 }: { top: number; size?: number }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', gap: 24 }}>
    {[
      { n: 'App Store', i: <IconoApple /> },
      { n: 'Google Play', i: <IconoPlay /> },
    ].map((t) => (
      <div key={t.n} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '18px 34px 18px 28px', borderRadius: 26, background: 'rgba(255,255,255,0.06)', boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.3)' }}>
        {t.i}
        <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: size, color: '#fff' }}>{t.n}</span>
      </div>
    ))}
  </div>
);

const Baifo = ({ pose, cx, base, alto }: { pose: string; cx: number; base: number; alto: number }) => {
  const ancho = alto * (BAIFO[pose] ?? 0.68);
  return <Img src={staticFile(`t15/${pose}`)} style={{ position: 'absolute', left: cx - ancho / 2, top: base - alto, width: ancho, height: alto, filter: 'drop-shadow(0 18px 24px rgba(0,0,0,0.5))' }} />;
};

const Logo = ({ cx, top, d }: { cx: number; top: number; d: number }) => (
  <div style={{ position: 'absolute', left: cx - d / 2, top, width: d, height: d, borderRadius: 999, overflow: 'hidden', boxShadow: '0 0 0 3px rgba(98,240,182,0.3), 0 30px 70px rgba(0,0,0,0.5)' }}>
    <Img src={staticFile('t15/logo-solo-morado.png')} style={{ width: '100%', height: '100%' }} />
  </div>
);

const Desliza = () => (
  <div style={{ position: 'absolute', right: 60, bottom: 50, fontFamily: 'Jakarta', fontWeight: 700, fontSize: 28, color: 'rgba(240,235,250,0.55)' }}>Desliza →</div>
);

const Lamina = ({ n }: { n: number }) => {
  if (n === 1)
    return (
      <Fondo>
        <Logo cx={540} top={210} d={230} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: 500, textAlign: 'center', fontFamily: 'Mona', fontWeight: 800, fontSize: 96, letterSpacing: -2, color: '#fff', lineHeight: 1.05 }}>
          Así empiezas
          <br />
          en <span style={{ color: MENTA }}>Camina</span>
        </div>
        <div style={{ position: 'absolute', left: 340, top: 790 }}>
          {PASOS.map((p, i) => (
            <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 26, height: 120 }}>
              <div style={{ width: 88, height: 88, borderRadius: 999, background: MENTA, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Mona', fontWeight: 900, fontSize: 50, color: '#12281F' }}>{i + 1}</div>
              <div style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 60, color: '#fff' }}>{p}</div>
            </div>
          ))}
        </div>
        <Desliza />
      </Fondo>
    );
  if (n === 2)
    return (
      <Fondo>
        <Encabezado paso={0} titulo="Descarga Camina" apoyo="Es gratis" />
        <div style={{ position: 'absolute', left: 110, right: 110, top: 480, height: 110, borderRadius: 999, background: 'rgba(255,255,255,0.08)', boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', gap: 22, padding: '0 40px' }}>
          <Lupa />
          <span style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: 48, color: '#fff' }}>Camina</span>
        </div>
        <div style={{ position: 'absolute', left: 110, right: 110, top: 640, height: 250, borderRadius: 46, background: 'rgba(42,26,85,0.9)', boxShadow: '0 40px 90px rgba(0,0,0,0.45), inset 0 0 0 2px rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: 32, padding: '0 40px' }}>
          <Img src={R('icon.png')} style={{ width: 170, height: 170, borderRadius: 40 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'Mona', fontWeight: 800, fontSize: 60, color: '#fff', letterSpacing: -1 }}>Camina</div>
            <div style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: 30, color: 'rgba(240,235,250,0.65)' }}>Gratis</div>
          </div>
          <div style={{ width: 196, height: 82, borderRadius: 999, background: MENTA, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 31, color: '#12281F' }}>Descargar</div>
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 950, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 700, fontSize: 36, color: 'rgba(240,235,250,0.8)' }}>Búscala como «Camina» en</div>
        <Tiendas top={1030} />
        <Baifo pose="3d-camina.png" cx={540} base={1345} alto={200} />
        <Desliza />
      </Fondo>
    );
  if (n === 3)
    return (
      <Fondo>
        <Encabezado paso={1} titulo="Crea tu cuenta" apoyo="Entra con Google, Apple o tu correo" />
        <Telefono src="welcome/0002.jpg" cx={540} top={440} ancho={410} />
        <Desliza />
      </Fondo>
    );
  if (n === 4)
    return (
      <Fondo>
        <Encabezado paso={1} titulo="Completa tu perfil" apoyo="Tu nombre, tu ciudad y los Términos" />
        <Telefono src="perfil/0075.jpg" cx={540} top={440} ancho={410} />
        <Desliza />
      </Fondo>
    );
  if (n === 5)
    return (
      <Fondo>
        <Encabezado paso={1} titulo="Tu meta y tus pasos" apoyo={<>Elige tu meta y activa <span style={{ color: MENTA }}>«Tus pasos»</span></>} />
        <Telefono src="meta/0005.jpg" cx={305} top={455} ancho={375} style={{ transform: 'rotate(-3deg)' }} />
        <Telefono src="permisos/0069.jpg" cx={775} top={440} ancho={375} style={{ transform: 'rotate(3deg)' }} />
        <Desliza />
      </Fondo>
    );
  if (n === 6)
    return (
      <Fondo>
        <Encabezado paso={2} titulo="Camina" apoyo="Tu teléfono ya cuenta tus pasos" />
        {[
          { top: 470, i: <IconoApple />, so: 'En iPhone', app: 'Salud' },
          { top: 670, i: <IconoAndroid />, so: 'En Android', app: 'Actividad física o Health Connect' },
        ].map((c) => (
          <div key={c.so} style={{ position: 'absolute', left: 70, right: 70, top: c.top, height: 170, borderRadius: 40, background: 'rgba(42,26,85,0.9)', boxShadow: '0 30px 70px rgba(0,0,0,0.4), inset 0 0 0 2px rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: 30, padding: '0 40px' }}>
            <div style={{ width: 96, height: 96, borderRadius: 28, background: 'rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{c.i}</div>
            <div>
              <div style={{ fontFamily: 'Jakarta', fontWeight: 700, fontSize: 32, color: 'rgba(240,235,250,0.65)' }}>{c.so}</div>
              <div style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 38, color: '#fff', marginTop: 2, whiteSpace: 'nowrap' }}>{c.app}</div>
            </div>
          </div>
        ))}
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ position: 'absolute', left: 531, top: 870 + i * 40, width: 18, height: 18, borderRadius: 99, background: MENTA, opacity: 0.4 + 0.3 * i, boxShadow: '0 0 14px rgba(98,240,182,0.8)' }} />
        ))}
        <Logo cx={540} top={1000} d={190} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1215, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 700, fontSize: 36, color: TXT }}>Camina los lee y los vuelve Puntos</div>
        <Desliza />
      </Fondo>
    );
  if (n === 7) {
    const cw = 820;
    const ch = (cw * 915) / 1290;
    return (
      <Fondo>
        <Encabezado paso={2} titulo={<>1.000 pasos = <span style={{ color: MENTA }}>1 Punto</span></>} />
        <div style={{ position: 'absolute', left: 540 - cw / 2, top: 360, width: cw, height: ch, borderRadius: 50, overflow: 'hidden', boxShadow: '0 60px 120px rgba(0,0,0,0.6), inset 0 0 0 2px rgba(255,255,255,0.08)' }}>
          <Img src={R('inicio/0129.jpg')} style={{ width: cw, height: ch }} />
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 360 + ch + 40, display: 'flex', justifyContent: 'center', gap: 22 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Img key={i} src={staticFile('t15/moneda.png')} style={{ width: 100, height: 100, filter: 'drop-shadow(0 0 16px rgba(98,240,182,0.55))' }} />
          ))}
        </div>
        {['Hasta 20 Puntos por día', 'Cuentan los pasos de hoy'].map((t, i) => (
          <div key={t} style={{ position: 'absolute', left: 0, right: 0, top: 1110 + i * 100, display: 'flex', justifyContent: 'center' }}>
            <div style={{ padding: '13px 34px', borderRadius: 999, background: 'rgba(98,240,182,0.12)', boxShadow: 'inset 0 0 0 2px rgba(98,240,182,0.45)', fontFamily: 'Jakarta', fontWeight: 800, fontSize: 38, color: MENTA }}>{t}</div>
          </div>
        ))}
        <Desliza />
      </Fondo>
    );
  }
  return (
    <Fondo>
      <Logo cx={540} top={170} d={240} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 460, textAlign: 'center', fontFamily: 'Mona', fontWeight: 800, fontSize: 92, letterSpacing: -2, color: '#fff' }}>Cada paso cuenta</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 570, textAlign: 'center', fontFamily: 'Mona', fontWeight: 800, fontSize: 80, letterSpacing: -1.5, color: MENTA }}>Camina y gana</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 715, textAlign: 'center', fontFamily: 'Jakarta', fontWeight: 700, fontSize: 36, color: 'rgba(240,235,250,0.8)' }}>Descárgala gratis</div>
      <Tiendas top={790} />
      <Baifo pose="3d-festeja.png" cx={540} base={1330} alto={400} />
    </Fondo>
  );
};

export const CarruselRegistro = ({ n }: { n: number }) => <Lamina n={n} />;
