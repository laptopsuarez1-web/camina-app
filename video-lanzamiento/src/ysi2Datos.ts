// «¿Y si cada paso contara?» v2 (8 dic): mismo ritmo y mismos cortes que la v1 (cada toma = 1 tiempo de la música,
// ≈ 19 cuadros), para que la banda sonora de la v1 (música + clics tipo teclado) siga cayendo justo en cada corte.
// Cambios: textos nuevos que se escriben letra por letra y quedan en pantalla hasta completar la pregunta,
// tomas nítidas (4K y fotos en alta), sin filtro viejo, pantallas de la app al día y todos los locales.
const TIEMPO = (30 * 60) / 94.646; // cuadros por tiempo
const T = TIEMPO;

export type Medio = { tipo: 'video' | 'foto' | 'app' | 'appvid'; src: string; desde?: number; origen?: string; zoom?: number; alto?: number };
// Una frase: líneas de palabras; cada palabra se escribe en la toma `toma` (índice dentro del grupo) a partir del cuadro `en`.
export type Pal = { t: string; toma: number; en?: number; verde?: boolean };
export type Frase = { desde: number; hasta: number; lineas: Pal[][]; arriba?: boolean };
export type Toma = { medio?: Medio; rafaga?: Medio[]; cada?: number; dur?: number; leyenda?: string };

const vid = (src: string, desde = 0): Medio => ({ tipo: 'video', src: `ysi2/v/${src}.mp4`, desde });
const foto = (src: string, origen = 'center', zoom = 1): Medio => ({ tipo: 'foto', src: `ysi2/f/${src}`, origen, zoom });
const app = (src: string): Medio => ({ tipo: 'app', src: `ysi2/app/${src}` });
const appvid = (src: string, desde = 0): Medio => ({ tipo: 'appvid', src: `ysi2/app/${src}.mp4`, desde });

export const TOMAS: Toma[] = [
  /* 0 */ { medio: vid('pies-vereda') },
  /* 1 */ { medio: foto('t-plaza-luis-de-fuentes.jpg', '50% 60%') },
  /* 2 */ { medio: vid('pies-parque') },
  /* 3 */ { medio: foto('t-monumento-luis-de-fuentes.jpg', 'center 40%'), leyenda: 'Plaza Luis de Fuentes · Tarija' },
  /* 4 */ { medio: vid('pies-hojas') },
  /* 5 */ { medio: vid('pies-cebra') },
  /* 6 */ { medio: vid('pies-cerca') },
  /* 7 */ { rafaga: [app('inicio.jpg'), app('actividad.jpg'), app('tarjetas.jpg'), app('ranking.jpg')], cada: 5 },
  /* 8 */ { medio: foto('lp-illimani.jpg', '62% center'), leyenda: 'Illimani · La Paz' },
  /* 9 */ { medio: foto('isla-del-sol-camino.jpg'), leyenda: 'Isla del Sol · Lago Titicaca' },
  /* 10 */ { medio: foto('sc-catedral.jpg', '50% center'), leyenda: 'Santa Cruz de la Sierra' },
  /* 11 */ { medio: foto('tiwanaku-puerta-del-sol.jpg'), leyenda: 'Tiwanaku · La Paz' },
  /* 12 */ { medio: foto('titicaca-terrazas.jpg') },
  /* 13 */ { rafaga: [foto('lp-noche.jpg'), foto('sc-plaza-24.jpg')], cada: 10, leyenda: 'La Paz · Santa Cruz' },
  /* 14 */ { medio: foto('banderas-bolivia.jpg'), leyenda: 'Bolivia' },
  /* 15 */ { medio: foto('t-mirador-copa.jpg', '98% center'), leyenda: 'Tarija' },
  /* 16 */ { medio: vid('plaza-fuente'), leyenda: 'Plaza principal · Tarija' },
  /* 17 */ { medio: foto('chunchos-san-roque.jpg', '58% center'), leyenda: 'Chunchos de San Roque' },
  /* 18 */ { medio: foto('san-roque-iglesia.jpg', 'center 30%') },
  /* 19 */ {
    rafaga: [foto('t-glorieta.jpg'), foto('puente-aereo.jpg'), foto('vinedos.jpg'), foto('t-casa-dorada.jpg', 'center 40%'), foto('san-jacinto.jpg'), foto('t-rueda-chapaca.jpg'), foto('t-plaza-luis-de-fuentes.jpg', '30% center'), foto('cartel-tarija.jpg')],
    cada: 5,
    dur: 2,
    leyenda: 'Tarija',
  },
  /* 20 */ { medio: vid('plaza-gente'), leyenda: 'Plaza Luis de Fuentes' },
  /* 21 */ { medio: foto('parque-bolivar-tarija.jpg'), leyenda: 'Parque Bolívar · Tarija' },
  /* 22 */ { medio: foto('tarija-calle-plaza.jpg'), leyenda: 'Centro · Tarija' },
  /* 23 */ { medio: foto('mercado-central-tarija.jpg'), leyenda: 'Mercado Central · Tarija' },
  /* 24 */ { medio: foto('t-casa-dorada.jpg', 'center 45%'), leyenda: 'Casa Dorada · Tarija' },
  /* 25 */ { medio: vid('plaza-fuente', 12) },
  // la app (pantallas reales de hoy, datos de ejemplo)
  /* 26 */ { medio: app('inicio.jpg'), leyenda: '1.000 pasos = 1 Punto' },
  /* 27 */ { medio: { ...app('mapa.webp'), alto: 990 }, dur: 2, leyenda: 'Locales en el mapa' },
  /* 28 */ { rafaga: [app('grupos.jpg'), app('ranking.jpg'), app('insignias.jpg'), app('tarjetas.jpg'), app('eventos.jpg')], cada: 4 },
  /* 29 */ { medio: appvid('canje-ficha', 4), dur: 2, leyenda: 'Canjea tus Puntos' },
  /* 30 */ { medio: appvid('canje-codigo', 6), leyenda: 'Código del local' },
  /* 31 */ { medio: appvid('canje-ok', 4), leyenda: 'Premio confirmado' },
];

const P = (t: string, toma: number, en = 0, verde = false): Pal => ({ t, toma, en, verde });
// Frases (índices de TOMAS). Cada palabra aparece letra por letra; la frase queda hasta su última toma.
export const FRASES: Frase[] = [
  { desde: 0, hasta: 2, lineas: [[P('¿Cuántos', 0, 1), P('pasos', 0, 9)], [P('das', 1, 1), P('al', 2, 0), P('día?', 2, 4)]] },
  { desde: 4, hasta: 6, lineas: [[P('¿Y si', 4, 1)], [P('cada', 5, 0), P('paso', 5, 6)], [P('contara?', 6, 0, true)]] },
  { desde: 8, hasta: 12, lineas: [[P('¿Y si', 8, 1), P('caminar', 9, 0)], [P('te', 10, 0), P('llevara', 10, 4), P('más', 11, 0)], [P('lejos?', 12, 0, true)]] },
  { desde: 15, hasta: 18, lineas: [[P('¿Y si', 15, 1)], [P('tu', 16, 0), P('ciudad', 16, 4)], [P('te lo', 17, 0)], [P('premiara?', 18, 0, true)]] },
  { desde: 22, hasta: 25, lineas: [[P('Premios', 22, 1)], [P('y descuentos', 23, 0)], [P('en los locales', 24, 0)], [P('de tu ciudad', 25, 0, true)]] },
  { desde: 26, hasta: 29, arriba: true, lineas: [[P('Cada', 26, 1), P('paso', 27, 0)], [P('cuenta', 29, 0, true)]] },
];

export const INTRO = Math.round(4 * TIEMPO);
export const UNIDADES = TOMAS.reduce((s, x) => s + (x.dur ?? 1), 0); // 35, como la v1
export const MONTAJE = Math.round(INTRO + UNIDADES * T) - INTRO;
export const TARJETA = Math.round(INTRO + UNIDADES * T + 8 * TIEMPO) - INTRO - MONTAJE;
export const bordes: number[] = [];
TOMAS.reduce((u, x) => {
  bordes.push(Math.round(INTRO + u * T));
  return u + (x.dur ?? 1);
}, 0);
bordes.push(INTRO + MONTAJE);
export const DUR_YSI2 = 1050;
