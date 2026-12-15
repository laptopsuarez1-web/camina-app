// Tráiler 15 s «Aquí sí se paga con pasos»: datos y lógica del tablero de letras que giran (split-flap).
// Archivo sin dependencias: lo usa el video (Trailer15.tsx) y el script que arma los efectos de sonido
// (scripts/t15_eventos.ts), así cada «clac» del audio cae en el mismo cuadro que la letra que gira.

export const FPS = 30;
export const DUR_T15 = 450; // 15 s
// Música: «Gimme that Groove!» (Mixkit 989) a 117,45 BPM. El golpe (drop) cae en el cuadro 90.
export const BEAT = (60 / 117.45) * FPS; // 15,325 cuadros por tiempo
export const B = (k: number) => Math.round(90 + BEAT * k);
// Silencio de la música entre B(17) y B(19); vuelve con el golpe final en B(19).
export const CORTE = B(17);
export const VUELVE = B(19);

export const FD = 3; // cuadros que dura cada giro de una letra
const ALFA = ' ABCDEFGHIJKLMNOPQRSTUVWXYZÁÍÑ0123456789.=+';

const hash = (a: number, b: number, c: number) => {
  let h = Math.imul(a + 1, 73856093) ^ Math.imul(b + 7, 19349663) ^ Math.imul(c + 13, 83492791);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return (h ^ (h >>> 16)) >>> 0;
};

export type Cambio = { f: number; t: string; m?: string; rapido?: boolean };
export type Fila = { id: number; n: number; stagger: number; cambios: Cambio[] };

const centrar = (s: string, n: number) => {
  const izq = Math.floor((n - [...s].length) / 2);
  return ' '.repeat(Math.max(0, izq)) + s + ' '.repeat(Math.max(0, n - izq - [...s].length));
};

type Giro = { f0: number; de: string; a: string; mDe: boolean; mA: boolean };
export type Tile = { giros: Giro[]; inicial: string };

// Para cada casilla: la lista de giros (de una letra a la siguiente) en el tiempo.
export const tiles = (fila: Fila): Tile[] => {
  const out: Tile[] = [];
  for (let col = 0; col < fila.n; col++) {
    const giros: Giro[] = [];
    let cur = ' ';
    let curM = false;
    let libre = -999;
    fila.cambios.forEach((c, ci) => {
      const txt = [...centrar(c.t, fila.n)];
      const mask = c.m ? [...centrar(c.m, fila.n)].map((x) => x === '1') : txt.map(() => false);
      const nuevo = txt[col];
      const nuevoM = mask[col];
      if (nuevo === cur && nuevoM === curM) return;
      if (nuevo === cur) {
        // solo cambia el color: un giro
        const f0 = Math.max(c.f + col * fila.stagger, libre);
        giros.push({ f0, de: cur, a: nuevo, mDe: curM, mA: nuevoM });
        libre = f0 + FD;
        curM = nuevoM;
        return;
      }
      const h = hash(fila.id, col, ci);
      const pasos = c.rapido ? 1 + (h % 2) : 3 + (h % 4); // 3 a 6 giros (o 1-2 si es rápido)
      let f0 = Math.max(c.f + col * fila.stagger + ((h >>> 5) % 2), libre);
      let de = cur;
      for (let i = 1; i <= pasos; i++) {
        const a = i === pasos ? nuevo : ALFA[1 + (hash(fila.id * 31 + i, col, ci + 5) % (ALFA.length - 1))];
        giros.push({ f0, de, a, mDe: i === 1 ? curM : false, mA: i === pasos ? nuevoM : false });
        de = a;
        f0 += FD;
      }
      libre = f0;
      cur = nuevo;
      curM = nuevoM;
    });
    out.push({ giros, inicial: ' ' });
  }
  return out;
};

// Qué muestra una casilla en el cuadro f: letra actual, y si está girando, la siguiente y el avance.
export const estado = (t: Tile, f: number) => {
  let actual = t.inicial;
  let mActual = false;
  for (const g of t.giros) {
    if (f >= g.f0 + FD) {
      actual = g.a;
      mActual = g.mA;
    } else if (f >= g.f0) {
      return { de: g.de, a: g.a, mDe: g.mDe, mA: g.mA, p: (f - g.f0) / FD };
    } else break;
  }
  return { de: actual, a: actual, mDe: mActual, mA: mActual, p: -1 };
};

// ---------- el guion del tablero ----------
// Gancho (3 filas de 9): «AQUÍ NO / SE PAGA / CON PLATA» → «AQUÍ SÍ … CON PASOS».
// «PLATA» gira a «PASOS» en el cuadro 40 (1,33 s): queda 1 s entero para leer el remate antes del golpe.
export const GIRO_PASOS = 40;
export const GANCHO: Fila[] = [
  { id: 1, n: 9, stagger: 1, cambios: [{ f: 0, t: ' AQUÍ NO ' }, { f: GIRO_PASOS, t: ' AQUÍ SÍ ', m: '000000110' }, { f: 84, t: '', rapido: true }] },
  { id: 2, n: 9, stagger: 1, cambios: [{ f: 3, t: ' SE PAGA ' }, { f: 84, t: '', rapido: true }] },
  { id: 3, n: 9, stagger: 1, cambios: [{ f: 6, t: 'CON PLATA' }, { f: GIRO_PASOS + 3, t: 'CON PASOS', m: '000011111' }, { f: 84, t: '', rapido: true }] },
];

// Precios (2 filas de 12) debajo de la foto del premio.
export const PRODUCTOS = [
  { f: B(0), foto: 'mac.jpg', etiqueta: 'GRATIS', local: 'Ulu', logo: 'logo-ulu.jpg', nombre: 'MACARONS', precio: '16.000 PASOS' },
  { f: B(4), foto: 'sal.jpg', etiqueta: 'GRATIS', local: 'La Galera', logo: 'logo-galera.png', nombre: '2 SALTEÑAS', precio: '15.000 PASOS' },
  { f: B(8), foto: 'hey.jpg', etiqueta: 'A Bs 35', local: 'Hey Bubble!', logo: 'logo-hey.png', nombre: '2 LIMONADAS', precio: '18.000 PASOS' },
];
const MP = '000000111111';
export const PRECIOS: Fila[] = [
  {
    id: 11,
    n: 12,
    stagger: 1,
    cambios: [
      ...PRODUCTOS.map((p) => ({ f: p.f + 2, t: p.nombre })),
      { f: B(12) + 2, t: '1.000 PASOS' },
      { f: CORTE + 2, t: 'CADA PASO' },
    ],
  },
  {
    id: 12,
    n: 12,
    stagger: 1,
    cambios: [
      ...PRODUCTOS.map((p) => ({ f: p.f + 8, t: p.precio, m: MP })),
      { f: B(12) + 8, t: '= 1 PUNTO', m: '111111111' },
      { f: CORTE + 10, t: 'CUENTA', m: '111111' },
    ],
  },
];

// Cuadros donde cae cada moneda que sale de Baifo hacia la moneda grande.
export const MONEDAS = [B(13), B(14), B(15), B(16)];
// Giros de la tarjeta grande (foto que gira como una paleta del tablero).
export const PAGINAS_F = [B(0), B(4), B(8), B(12), CORTE + 2, VUELVE];
export const FD_TARJETA = 9;

// Todos los giros de letras (para el sonido).
export const eventosLetras = () => {
  const ev: number[] = [];
  for (const fila of [...GANCHO, ...PRECIOS]) for (const t of tiles(fila)) for (const g of t.giros) ev.push(g.f0);
  return ev.sort((a, b) => a - b);
};
