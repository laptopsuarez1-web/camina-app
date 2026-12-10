import { AbsoluteFill, Audio, Img, interpolate, useCurrentFrame } from 'remotion';
import { Baifo, Chip, Display, E_IO, FONDO, LILA, MENTA, S, sp, Tiendas, Titular, tw } from './kit15';

// CAMINA · reel de 15 s «Cuentas claras» (una calculadora).
// Baifo no entiende cuánto valen sus pasos; la calculadora hace las cuentas (reglas reales de la app):
// 8.000 ÷ 1.000 = 8 Puntos · 7 días seguidos con 5.000 pasos = +5 Puntos · invitas a un amigo = +5 Puntos ·
// 16 Puntos = Macarons gratis en Ulu. Cierre: «Cuentas claras.», «Camina y gana», tiendas.
// Música: Mixkit 610 «Are U Ready For This?» desde el inicio (117,45 BPM, un tiempo cada 15,3 cuadros).

export const DUR_CALCULADORA = 450;
const BT = (60 / 117.45) * 30;
const K = (k: number) => Math.round(0.6 + BT * k);

type Tecla = { t: string; tipo: 'num' | 'op' | 'ac' | 'igual'; ancho?: number };
const TECLAS: Tecla[][] = [
  [{ t: 'AC', tipo: 'ac' }, { t: '±', tipo: 'op' }, { t: '%', tipo: 'op' }, { t: '÷', tipo: 'op' }],
  [{ t: '7', tipo: 'num' }, { t: '8', tipo: 'num' }, { t: '9', tipo: 'num' }, { t: '×', tipo: 'op' }],
  [{ t: '4', tipo: 'num' }, { t: '5', tipo: 'num' }, { t: '6', tipo: 'num' }, { t: '−', tipo: 'op' }],
  [{ t: '1', tipo: 'num' }, { t: '2', tipo: 'num' }, { t: '3', tipo: 'num' }, { t: '+', tipo: 'op' }],
  [{ t: '0', tipo: 'num', ancho: 2 }, { t: '.', tipo: 'num' }, { t: '=', tipo: 'igual' }],
];

// las cuentas: cada tecla con su cuadro, y lo que muestra la pantalla
export const RESULTADOS = { puntos: K(5), racha: K(10), amigo: K(15), premio: K(19) };
const TOQUES: [number, string][] = [
  [K(1), '8'], [K(1) + 5, '0'], [K(1) + 10, '0'], [K(2) + 2, '0'],
  [K(3), '÷'],
  [K(3) + 8, '1'], [K(3) + 12, '0'], [K(4), '0'], [K(4) + 4, '0'],
  [RESULTADOS.puntos, '='],
  [K(8) + 2, 'AC'], [K(9), '7'], [RESULTADOS.racha, '='],
  [K(12) + 2, 'AC'], [K(13), '1'], [K(14), '+'], [RESULTADOS.amigo, '='],
  [K(16) + 2, 'AC'], [K(17), '1'], [K(17) + 6, '6'], [RESULTADOS.premio, '='],
];
export const TOQUES_F = TOQUES.map(([f]) => f);
type Pantalla = { f: number; num: string; etiqueta: string; op?: string; foto?: boolean };
const PANTALLAS: Pantalla[] = [
  { f: -99, num: '0', etiqueta: '' },
  { f: K(1), num: '8', etiqueta: 'PASOS' },
  { f: K(1) + 5, num: '80', etiqueta: 'PASOS' },
  { f: K(1) + 10, num: '800', etiqueta: 'PASOS' },
  { f: K(2) + 2, num: '8.000', etiqueta: 'PASOS' },
  { f: K(3), num: '8.000', etiqueta: 'PASOS', op: '÷' },
  { f: K(3) + 8, num: '1', etiqueta: '', op: '÷' },
  { f: K(3) + 12, num: '10', etiqueta: '', op: '÷' },
  { f: K(4), num: '100', etiqueta: '', op: '÷' },
  { f: K(4) + 4, num: '1.000', etiqueta: '', op: '÷' },
  { f: RESULTADOS.puntos, num: '8', etiqueta: 'PUNTOS' },
  { f: K(8) + 2, num: '0', etiqueta: '' },
  { f: K(9), num: '7', etiqueta: 'DÍAS SEGUIDOS' },
  { f: RESULTADOS.racha, num: '5', etiqueta: 'PUNTOS DE RACHA', op: '+' },
  { f: K(12) + 2, num: '0', etiqueta: '' },
  { f: K(13), num: '1', etiqueta: 'AMIGO' },
  { f: K(14), num: '1', etiqueta: 'AMIGO', op: '+' },
  { f: RESULTADOS.amigo, num: '5', etiqueta: 'PUNTOS', op: '+' },
  { f: K(16) + 2, num: '0', etiqueta: '' },
  { f: K(17), num: '1', etiqueta: 'PUNTOS' },
  { f: K(17) + 6, num: '16', etiqueta: 'PUNTOS' },
  { f: RESULTADOS.premio, num: '', etiqueta: '', foto: true },
];
export const FIN_C = K(21); // la calculadora baja y entra el cierre
export const GOLPE_C = K(28);

const W = 820;
const X0 = 540 - W / 2;
const Y0 = 470;
const PAN_H = 330;
const TK_W = 172;
const TK_H = 128;
const GAP = 20;

const Pantallita = ({ f }: { f: number }) => {
  let p = PANTALLAS[0];
  for (const x of PANTALLAS) if (f >= x.f) p = x;
  const res = [RESULTADOS.puntos, RESULTADOS.racha, RESULTADOS.amigo].find((r) => f >= r && f < r + 12);
  const flash = res !== undefined ? Math.exp(-(f - res) / 4) : 0;
  const foto = p.foto ? tw(f, RESULTADOS.premio, RESULTADOS.premio + 10, 0, 1, E_IO) : 0;
  const chip = p.foto ? sp(f - RESULTADOS.premio - 8, 12, 0.5) : 0;
  return (
    <div style={{ position: 'absolute', left: 40, top: 40, width: W - 80, height: PAN_H, borderRadius: 30, overflow: 'hidden', background: 'linear-gradient(180deg,#0B0F10 0%,#0A0C10 100%)', boxShadow: 'inset 0 8px 26px rgba(0,0,0,0.9), inset 0 0 0 2px rgba(98,240,182,0.08)' }}>
      <div style={{ position: 'absolute', inset: 0, background: `rgba(98,240,182,${flash * 0.12})` }} />
      {!p.foto && (
        <>
          <div style={{ position: 'absolute', left: 34, top: 26, fontFamily: 'Mona', fontWeight: 800, fontSize: 54, color: MENTA, opacity: p.op ? 1 : 0 }}>{p.op}</div>
          <div style={{ position: 'absolute', right: 34, top: 50, transform: `scale(${1 + flash * 0.06})`, transformOrigin: '100% 50%' }}>
            <Display texto={p.num} alto={170} color={MENTA} celdas={5} apagado="rgba(98,240,182,0.05)" />
          </div>
          <div style={{ position: 'absolute', right: 38, bottom: 26, fontFamily: 'Jakarta', fontWeight: 800, fontSize: 30, letterSpacing: 5, color: 'rgba(98,240,182,0.75)' }}>{p.etiqueta}</div>
        </>
      )}
      {p.foto && (
        <div style={{ position: 'absolute', inset: 0, opacity: foto }}>
          <Img src={S('mac.jpg')} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 55%', transform: `scale(${1.1 - 0.08 * foto})` }} />
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '50%', background: 'linear-gradient(180deg,rgba(10,6,18,0),rgba(10,6,18,0.8))' }} />
          <div style={{ position: 'absolute', left: 26, bottom: 24, display: 'flex', gap: 12, opacity: Math.min(1, chip * 1.5), transform: `translateY(${(1 - chip) * 24}px)` }}>
            <Chip bg={MENTA}>GRATIS</Chip>
            <Chip bg="rgba(10,6,18,0.85)" color="#fff" style={{ boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.2)' }}>
              Macarons · Ulu
            </Chip>
          </div>
        </div>
      )}
    </div>
  );
};

const Teclado = ({ f }: { f: number }) => {
  const out = [];
  for (let r = 0; r < TECLAS.length; r++) {
    let c = 0;
    for (const tk of TECLAS[r]) {
      const ancho = (tk.ancho ?? 1) * TK_W + ((tk.ancho ?? 1) - 1) * GAP;
      const x = 40 + c * (TK_W + GAP);
      const y = 40 + PAN_H + 34 + r * (TK_H + GAP);
      const toque = TOQUES.filter(([tf, t]) => t === tk.t && f >= tf && f < tf + 7).pop();
      const p = toque ? 1 - (f - toque[0]) / 7 : 0;
      const bg = tk.tipo === 'igual' ? MENTA : tk.tipo === 'op' ? '#3A2C5A' : tk.tipo === 'ac' ? '#4A3570' : '#2A2140';
      const color = tk.tipo === 'igual' ? '#120c1f' : tk.tipo === 'op' ? MENTA : tk.tipo === 'ac' ? LILA : '#F0EBFA';
      out.push(
        <div
          key={`${r}-${c}`}
          style={{
            position: 'absolute',
            left: x,
            top: y,
            width: ancho,
            height: TK_H,
            borderRadius: 34,
            background: bg,
            boxShadow: `0 ${10 - p * 8}px 0 rgba(0,0,0,0.45), inset 0 2px 0 rgba(255,255,255,0.10)${p > 0 ? `, 0 0 ${40 * p}px rgba(98,240,182,${0.5 * p})` : ''}`,
            transform: `translateY(${p * 8}px)`,
            filter: `brightness(${1 + p * 0.45})`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: tk.ancho ? 'flex-start' : 'center',
            paddingLeft: tk.ancho ? 62 : 0,
            fontFamily: 'Mona',
            fontWeight: 700,
            fontSize: tk.tipo === 'ac' ? 50 : 66,
            color,
          }}
        >
          {tk.t}
        </div>,
      );
      c += tk.ancho ?? 1;
    }
  }
  return <>{out}</>;
};

// monedas que saltan de la pantalla en cada resultado
const Salto = ({ f, en, texto }: { f: number; en: number; texto: string }) => {
  const s = f - en;
  if (s < 0 || s > 34) return null;
  const e = sp(s, 10, 0.45);
  const y = Y0 + 40 - s * 7 + s * s * 0.1;
  const op = tw(s, 22, 34, 1, 0);
  return (
    <div style={{ position: 'absolute', left: 540 + 250, top: y - 80, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, opacity: op, transform: `scale(${e}) rotate(${(1 - e) * -30}deg)` }}>
      <Img src={S('moneda.png')} style={{ width: 120, height: 120, filter: 'drop-shadow(0 0 20px rgba(98,240,182,0.6))' }} />
      <span style={{ fontFamily: 'Jakarta', fontWeight: 800, fontSize: 36, color: MENTA, whiteSpace: 'nowrap' }}>{texto}</span>
    </div>
  );
};

export const Calculadora15 = ({ audio = true }: { audio?: boolean }) => {
  const f = useCurrentFrame();
  const baja = tw(f, FIN_C, FIN_C + 16, 0, 1, E_IO);
  const golpe = f >= GOLPE_C ? Math.exp(-(f - GOLPE_C) / 8) : 0;
  const entra = sp(f, 14, 0.7);
  // Baifo asoma por arriba de la calculadora sin entender (y vuelve a asomarse cuando llega el amigo)
  const asoma = tw(f, 6, 18, 0, 1) * (1 - tw(f, RESULTADOS.puntos - 6, RESULTADOS.puntos + 2, 0, 1));
  const amigo = f >= K(13) && f < FIN_C ? sp(f - K(13), 11, 0.5) * (1 - tw(f, K(16), K(16) + 8, 0, 1)) : 0;
  const logo = sp(f - (FIN_C + 6), 11, 0.6);
  return (
    <AbsoluteFill style={{ background: FONDO, overflow: 'hidden' }}>
      {audio && <Audio src={S('mezcla-calculadora.wav')} />}
      <AbsoluteFill style={{ background: `radial-gradient(70% 40% at 50% ${30 + baja * -10}%, rgba(91,49,163,${0.34 + golpe * 0.35}) 0%, rgba(32,10,82,0.2) 50%, rgba(22,16,31,0) 78%)` }} />
      {/* textos */}
      <Titular f={f} en={2} sale={RESULTADOS.puntos - 4} top={200} size={78}>
        ¿Cuánto valen
        <br />
        tus pasos?
      </Titular>
      <Titular f={f} en={RESULTADOS.puntos + 2} sale={K(8) - 3} top={240} size={70}>
        1.000 pasos = <span style={{ color: MENTA }}>1 Punto</span>
      </Titular>
      <Titular f={f} en={K(8) + 4} sale={K(12) - 4} top={200} size={64}>
        7 días seguidos
        <br />
        con 5.000 pasos
      </Titular>
      <Titular f={f} en={K(12) + 4} sale={K(16) - 4} top={240} size={70}>
        Invitas a un <span style={{ color: MENTA }}>amigo</span>
      </Titular>
      <Titular f={f} en={K(16) + 4} sale={FIN_C - 2} top={200} size={64}>
        Y los canjeas
        <br />
        por <span style={{ color: MENTA }}>premios</span>
      </Titular>
      {/* Baifo detrás del borde de arriba */}
      {asoma > 0 && <Baifo pose="3d-confundido.png" cx={880} base={Y0 + 300 - asoma * 190} alto={300} style={{ transform: `rotate(${Math.sin(f / 6) * 3}deg)` }} />}
      {/* calculadora */}
      <div style={{ position: 'absolute', left: X0, top: Y0, width: W, height: 1500, transform: `translateY(${(1 - entra) * 500 + baja * 1650}px)`, opacity: 1 - tw(f, FIN_C + 6, FIN_C + 16, 0, 1) }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 64, background: 'linear-gradient(170deg,#2B2140 0%,#1A1427 40%,#120E1B 100%)', boxShadow: '0 60px 120px rgba(0,0,0,0.6), inset 0 0 0 3px rgba(255,255,255,0.06), inset 0 3px 0 rgba(255,255,255,0.10)' }} />
        <Pantallita f={f} />
        <Teclado f={f} />
      </div>
      {/* el amigo que llega (Baifo saluda) */}
      {amigo > 0 && <Baifo pose="3d-saluda.png" cx={112} base={Y0 + 60} alto={240} style={{ transform: `scale(${amigo})` }} />}
      <Salto f={f} en={RESULTADOS.puntos} texto="+8 Puntos" />
      <Salto f={f} en={RESULTADOS.racha} texto="+5 Puntos" />
      <Salto f={f} en={RESULTADOS.amigo} texto="+5 Puntos" />
      {/* cierre */}
      {f >= FIN_C + 4 && (
        <>
          <div style={{ position: 'absolute', left: 540 - 130, top: 330, width: 260, height: 260, borderRadius: 999, overflow: 'hidden', transform: `scale(${logo * (1 + golpe * 0.08)})`, boxShadow: '0 0 0 2px rgba(255,255,255,0.1), 0 30px 70px rgba(0,0,0,0.5)' }}>
            <Img src={S('logo-solo-morado.png')} style={{ width: '100%', height: '100%' }} />
          </div>
          <Titular f={f} en={FIN_C + 10} top={650} size={96}>
            Cuentas claras.
          </Titular>
          <Titular f={f} en={FIN_C + 16} top={760} size={84} color={MENTA}>
            Camina y gana
          </Titular>
          <Tiendas f={f} en={FIN_C + 24} top={920} />
          <Baifo pose="3d-festeja.png" cx={540} base={1520} alto={interpolate(sp(f - (FIN_C + 20), 10, 0.5), [0, 1], [0, 420])} style={{ transform: `translateY(${-Math.abs(Math.sin(((f - FIN_C) / BT) * Math.PI)) * 40}px)` }} />
        </>
      )}
      {golpe > 0 && <AbsoluteFill style={{ background: `rgba(98,240,182,${golpe * 0.15})` }} />}
    </AbsoluteFill>
  );
};
