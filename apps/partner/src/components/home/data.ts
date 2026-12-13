// Contenido de la portada (caminaapp.com). Todo sale de reglas y datos reales de Camina:
// README del monorepo, términos (LegalContent), docs/marketing/BRIEF-CONTENIDO.md y la portada anterior.
// No agregar cifras, comercios, premios ni testimonios que no estén confirmados.
import { WHATSAPP_NUMBER } from '@/lib/plans';

// Comercios y premios tal como se ven en la app oficial (pantalla Canjes y fichas, tomados de la base).
// Si un dato no se ve en la app (por ejemplo, el detalle de un premio), no se pone.
export type Premio = { nombre: string; detalle?: string; puntos: number };
export type Local = { id: string; nombre: string; categoria: string; direccion: string; logo: string; portada?: string; premios: Premio[] };
const L = (n: string) => `/web/locales/${n}.jpg`;
export const LOCALES: Local[] = [
  {
    id: 'bloom',
    nombre: 'Bloom',
    categoria: 'Belleza',
    direccion: 'Ramón Rojas entre Madrid e Ingavi',
    logo: L('bloom-app'),
    portada: L('bloom-cover'),
    premios: [
      { nombre: 'Diseño y perfilado de cejas', detalle: '25% de descuento', puntos: 25 },
      { nombre: 'Retirado de gel / acrílico', detalle: 'Gratis', puntos: 35 },
      { nombre: 'Manicura o pedicura tradicional', detalle: '20 Bs de descuento', puntos: 50 },
    ],
  },
  {
    id: 'fripaps',
    nombre: "Fripap's",
    categoria: 'Gastronomía',
    direccion: 'Calle Virginio Lema casi Suipacha',
    logo: L('fripaps-app'),
    portada: L('fripaps-cover'),
    premios: [
      { nombre: 'Salchipapa', detalle: '20% de descuento', puntos: 25 },
      { nombre: 'Panchito', detalle: 'Gratis', puntos: 38 },
    ],
  },
  {
    id: 'galera',
    nombre: 'Salteñería La Galera',
    categoria: 'Salteñas y empanadas',
    direccion: 'Avenida La Paz',
    logo: L('galera-app'),
    premios: [
      { nombre: 'Compra de 6 salteñas', detalle: '20% de descuento', puntos: 15 },
      { nombre: '2 salteñas', detalle: 'Gratis', puntos: 15 },
    ],
  },
  { id: 'cancheritos', nombre: 'Cancheritos F.C', categoria: 'Gimnasio y deporte', direccion: 'Cancha García Agreda', logo: L('cancheritos-app'), portada: L('cancheritos-cover'), premios: [] },
  {
    id: 'viviana',
    nombre: 'Viviana',
    categoria: 'Estética y belleza',
    direccion: 'Federico Ávila 644',
    logo: L('viviana-app'),
    portada: L('viviana-cover'),
    premios: [{ nombre: 'Lavado y planchado', detalle: 'Gratis', puntos: 150 }],
  },
  { id: 'sabor', nombre: 'Sabor y Vida', categoria: 'Restaurante', direccion: 'Calle Suipacha', logo: L('sabor-app'), premios: [] },
  {
    id: 'luzdevida',
    nombre: 'Fisioterapia Luz de Vida',
    categoria: 'Fisioterapia',
    direccion: 'Calle San Roque esquina Santo Domingo',
    logo: L('luzdevida-app'),
    portada: L('luzdevida-cover'),
    premios: [
      { nombre: 'Ozonoterapia', detalle: '25% de descuento', puntos: 80 },
      { nombre: 'Masaje de descarga', detalle: '50% de descuento', puntos: 100 },
      { nombre: 'Sesión de fisioterapia', detalle: 'Gratis', puntos: 180 },
      { nombre: 'Plasma rico en plaquetas', detalle: '25% de descuento', puntos: 200 },
    ],
  },
  { id: 'elite', nombre: 'Elite Team', categoria: 'Artes marciales', direccion: 'Ingavi esquina Carlos Lazcano', logo: L('elite-app'), portada: L('elite-cover'), premios: [{ nombre: 'Día de entrenamiento', detalle: 'Gratis', puntos: 75 }] },
  {
    id: 'mush',
    nombre: 'Mush',
    categoria: 'Juice bar',
    direccion: 'Calle Suipacha esquina Virginio Lema',
    logo: L('mush-app'),
    premios: [
      { nombre: 'Frappé Müsh', detalle: '1 Bs de descuento', puntos: 6 },
      { nombre: 'Jugo Müsh', detalle: '2 Bs de descuento', puntos: 8 },
    ],
  },
  { id: 'chacha', nombre: 'ChaCha', categoria: 'Café', direccion: 'Calle 15 de Abril', logo: L('chacha-app'), premios: [] },
  // Army Box y BEFIT todavía no subieron logo: llevan el ícono de su rubro, igual que en el mapa de la app.
  { id: 'armybox', nombre: 'Army Box Tarija', categoria: 'Gimnasio y deporte', direccion: 'Av. Jaime Paz Zamora antes de la Av. España', logo: L('armybox-app'), premios: [] },
  { id: 'befit', nombre: 'BEFIT Gym', categoria: 'Gimnasio y deporte', direccion: 'Av. La Paz casi esquina Circunvalación Las Torretas', logo: L('armybox-app'), premios: [] },
  {
    id: 'kava',
    nombre: 'Káva Eco Coffee',
    categoria: 'Cafetería y brunch',
    direccion: 'Av. Víctor Paz frente al monumento (otra sucursal en Av. Los Ceibos y Mario Cossio)',
    logo: L('kava-app'),
    premios: [
      { nombre: 'Combo Camina', detalle: 'Café americano y brownie de chocolate · Combo a Bs 23', puntos: 58 },
      { nombre: 'Combo Camina (sucursal Senac)', detalle: 'Café americano o soda italiana · Gratis', puntos: 45 },
    ],
  },
  { id: 'ulu', nombre: 'Ulu', categoria: 'Café', direccion: 'Gral Pantoja #665', logo: L('ulu-app'), premios: [{ nombre: 'Macarons', detalle: 'Gratis', puntos: 16 }] },
  {
    id: 'billarmania',
    nombre: 'Billarmanía',
    categoria: 'Billar',
    direccion: 'Calle Ingavi, esquina Lazcano',
    logo: L('billarmania-app'),
    premios: [
      { nombre: 'Cerveza', detalle: '20% de descuento', puntos: 12 },
      { nombre: 'Juego desde la 4.ª hora', detalle: '25% de descuento', puntos: 20 },
      { nombre: '1 hora de juego', detalle: 'Gratis', puntos: 45 },
      { nombre: '2 horas de juego', detalle: 'Gratis', puntos: 80 },
      { nombre: '3 horas de juego', detalle: 'Gratis', puntos: 110 },
    ],
  },
  {
    id: 'heybubble',
    nombre: 'Hey Bubble',
    categoria: 'Bubble tea',
    direccion: 'Calle 15 de Abril entre Colón y Daniel Campos',
    logo: L('heybubble-app'),
    premios: [{ nombre: 'Combo Camina', detalle: '2 limonadas que cambian de color + bobas · Combo a Bs 35', puntos: 18 }],
  },
  { id: 'pitza', nombre: 'Pitza', categoria: 'Pizza', direccion: 'Calle 15 de Abril entre Sucre y Daniel Campos', logo: L('pitza-app'), premios: [] },
  { id: 'burgershop', nombre: 'Burgershop', categoria: 'Burgers', direccion: 'Av. España entre Heriberto Trigo', logo: L('burgershop-app'), premios: [] },
  { id: 'bros', nombre: 'Bros FC', categoria: 'Fútbol', direccion: 'Deportivo Maracaná', logo: L('bros-app'), premios: [] },
  { id: 'sportline', nombre: 'SportLine', categoria: 'Calzado', direccion: 'Calle Colón pasando la Madrid', logo: L('sportline-app'), premios: [] },
  { id: 'rouss', nombre: 'Rouss Cafe', categoria: 'Café', direccion: 'Av. German Busch', logo: L('rouss-app'), portada: L('rouss-cover'), premios: [{ nombre: 'Cuñape', detalle: 'Gratis', puntos: 20 }, { nombre: 'Frappuccino', detalle: '30% de descuento', puntos: 40 }] },
];

export const CONTACTO = {
  whatsapp: `https://wa.me/${WHATSAPP_NUMBER}`,
  whatsappTexto: '+591 627 14286',
  email: 'hola@caminaapp.com',
  instagram: 'https://www.instagram.com/camina_app',
  instagramTexto: '@camina_app',
};

// Estado de salida en las tiendas. La fecha no está confirmada: no se publica ninguna.
export const SALIDA = 'Ya en Google Play · Muy pronto en App Store';

// Enlaces externos de la portada: siempre a destinos que existen.
export const RUTAS = { comercios: '/comercios', registro: '/registro', login: '/login', guia: '/guia', terminos: '/terminos', privacidad: '/privacidad', eliminar: '/eliminar-cuenta' };

// Hasta que las tiendas aprueben la app, los botones de descarga se muestran como "Próximamente" (sin link).
// Cuando haya link público de la tienda, poner la URL aquí y el botón pasa a ser un enlace real.
export const TIENDAS: { nombre: 'App Store' | 'Google Play'; url: string | null }[] = [
  { nombre: 'App Store', url: null },
  { nombre: 'Google Play', url: 'https://play.google.com/store/apps/details?id=bo.camina.app' },
];

export const EMAIL_AVISAME = `mailto:${CONTACTO.email}?subject=${encodeURIComponent('Avísenme cuando Camina esté disponible')}&body=${encodeURIComponent('Hola! Quiero que me avisen por correo cuando Camina esté disponible en la tienda de mi celular.')}`;

// Capturas reales de la app (modo oscuro, como en todo el material de Camina).
const C = (n: string) => `/web/cap/${n}.jpg`;
export const CAP = {
  inicio: C('inicio-dark'),
  inicioClaro: C('inicio'),
  actividad: C('actividad-dark'),
  puntos: C('puntos-nuevo-dark'),
  // Capturas nuevas de la app oficial (noviembre 2026), con la barra de estado limpia.
  mapa: '/web/app/mapa-comercios-v2.jpg',
  premiosFripaps: '/web/app/premios-fripaps.jpg',
  canjes: '/web/app/canjes-v2.jpg',
  fichaLocal: '/web/app/ficha-fripaps.jpg',
  calificar: C('canje-calificar-v3-dark'),
  compartir: C('canje-historia-v3-dark'),
  perfil: C('perfil-insignias-dark'),
  ranking: C('ranking-nuevo-dark'),
  retos: C('retos-dark'),
  desafios: C('desafios-dark'),
  rachas: C('rachas-dark'),
  insignias: C('insignias-dark'),
  grupo: C('grupo-v4-dark'),
  eventos: C('eventos-dark'),
  rutaEvento: C('eventos-ruta-nov-dark'),
  rutaMapa: C('ruta-mapa-nov-dark'),
};

// Grabación de la app oficial: Ruta del mes, los 3 locales, el recorrido a pie y la ficha del local.
export const VID_RUTA = { poster: '/web/app/ruta-app.jpg', src: '/web/app/ruta-app.mp4' };
// Grabación de la app oficial: la Tarjeta de fidelidad llenando sus sellos.
export const VID_TARJETA = { poster: '/web/app/tarjeta-app.jpg', src: '/web/app/tarjeta-app.mp4' };

// Cómo funciona: 4 momentos, cada uno con su pantalla real.
export const ETAPAS = [
  {
    n: '01',
    t: 'Sal a caminar.',
    d: 'Al trabajo, a clases, a la plaza. Camina cuenta tus pasos sola.',
    dato: 'Sin gimnasio, sin equipo y sin pagar nada',
    img: CAP.actividad,
    alt: 'Pantalla Actividad de Camina con los pasos de la semana',
  },
  {
    n: '02',
    t: 'Tus pasos suman.',
    d: 'Cada 1.000 pasos, 1 Punto. Abre la app cada día para que sumen.',
    dato: 'Hasta 20 Puntos por día; duran 90 días',
    img: CAP.puntos,
    alt: 'Pantalla Tus Puntos de Camina con el saldo y los movimientos',
  },
  {
    n: '03',
    t: 'Conoce tu ciudad.',
    d: 'En el mapa ves los lugares cerca de ti y lo que ofrece cada uno.',
    dato: 'Comida, belleza, deporte y más',
    img: CAP.mapa,
    alt: 'Mapa de Camina con los comercios cercanos',
  },
  {
    n: '04',
    t: 'Recibe tu premio.',
    d: 'Es el empujón extra: eliges el premio, vas al local y escribes su código. Listo al instante.',
    dato: 'Puedes volver al mismo local cada 14 días',
    img: CAP.canjes,
    alt: 'Pantalla Premios de Camina con los comercios y sus premios',
  },
] as const;

// Comunidad: cuatro funciones, cada una con su pantalla real.
export const COMUNIDAD = [
  {
    id: 'ranking',
    tab: 'Ranking',
    t: 'Mira dónde estás.',
    d: 'Tu puesto en todo Camina y entre tus amigos. El ranking se reinicia cada lunes: siempre hay revancha.',
    img: CAP.ranking,
    alt: 'Ranking semanal de Camina',
  },
  {
    id: 'grupos',
    tab: 'Grupos',
    t: 'Camina con tu gente.',
    d: 'Arma un grupo con amigos, familia o compañeros. Tienen meta de la semana, podio y chat.',
    img: CAP.grupo,
    alt: 'Grupo de Camina con podio y meta de la semana',
  },
  {
    id: 'insignias',
    tab: 'Insignias',
    t: 'Tus locales favoritos, en tu perfil.',
    d: 'Cada canje te sube de nivel en ese local: Visitante, Habitual y Fan. Eliges hasta 5 insignias para mostrar.',
    img: '/web/app/insignias-app.jpg',
    alt: 'Pantalla Mis insignias de Camina',
  },
  {
    id: 'eventos',
    tab: 'Eventos',
    t: 'Más que caminar.',
    d: 'Caminatas, desafíos y sorteos con marcas y comercios de tu ciudad. Te sumas desde la app y ganas premios o Puntos extra.',
    img: CAP.eventos,
    alt: 'Pantalla Eventos de Camina con eventos de ejemplo',
  },
] as const;

export const RUTA_PREMIOS = [
  ['x2', 'Día doble', 'Eliges un día del mes siguiente en que tus pasos valen el doble.'],
  ['badge', 'Insignia del mes', 'La de esa Ruta, para tu perfil.'],
  ['ticket', 'Boleto al sorteo', 'Entras al sorteo exclusivo del mes.'],
] as const;

export const DUDAS = [
  ['¿Camina es solo para ganar premios?', 'No. Camina es una app para ponerte en movimiento: caminar cada día, conocer tu ciudad y mantener el hábito. Los premios de los comercios son el empujón extra. Y aunque no tengas Camina, salir a caminar siempre es buena idea.'],
  ['¿Tengo que pagar algo?', 'No. Camina es gratis para todos y no te pedimos datos de pago.'],
  ['¿Necesito ir al gimnasio?', 'No. Cuentan los pasos de tu día: al trabajo, a la tienda, a la plaza.'],
  [
    '¿Cómo cuenta mis pasos?',
    'Camina lee tus pasos desde Salud en iPhone o Health Connect en Android, y te pide permiso la primera vez. Abre la app cada día: solo los pasos de los días en que la abres suman Puntos (los demás se ven en Actividad, pero no suman). Los pasos escritos a mano no cuentan.',
  ],
  [
    '¿Cómo cuenta una visita de la Ruta?',
    'Al pagar, escribes en la app el código del local (el mismo de los canjes), estando ahí. El local confirma desde su panel que compraste y la visita se suma a tu Ruta.',
  ],
] as const;
