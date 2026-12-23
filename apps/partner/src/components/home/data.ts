// Contenido de la portada (caminaapp.com). Todo sale de reglas y datos reales de Camina:
// README del monorepo, términos (LegalContent), docs/marketing/BRIEF-CONTENIDO.md y la portada anterior.
// No agregar cifras, comercios, premios ni testimonios que no estén confirmados.
import { WHATSAPP_NUMBER } from '@/lib/plans';

// Un local y sus premios, como los usa la web. Los datos salen de la base (lib/locales-publicos.ts).
export type Premio = { nombre: string; detalle?: string; puntos: number; gratis?: boolean; img?: string };
export type Local = { id: string; nombre: string; categoria: string; direccion: string; logo?: string; portada?: string; lugar?: [lng: number, lat: number]; premios: Premio[] };
// Nombre, rubro y dirección bien escritos: algunos locales los cargaron en mayúsculas o con abreviaturas.
// Un local que no está aquí se muestra con lo que cargó en su panel.
export const FICHAS: readonly (readonly [nombre: string, categoria: string, direccion: string])[] = [
  ['Bloom', 'Belleza', 'Ramón Rojas entre Madrid e Ingavi'],
  ["Fripap's", 'Gastronomía', 'Calle Virginio Lema casi Suipacha'],
  ['Salteñería La Galera', 'Salteñas y empanadas', 'Avenida La Paz'],
  ['Cancheritos F.C', 'Gimnasio y deporte', 'Cancha García Agreda'],
  ['Viviana', 'Estética y belleza', 'Federico Ávila 644'],
  ['Sabor y Vida', 'Restaurante', 'Calle Suipacha'],
  ['Fisioterapia Luz de Vida', 'Fisioterapia', 'Calle San Roque esquina Santo Domingo'],
  ['Elite Team', 'Artes marciales', 'Ingavi esquina Carlos Lazcano'],
  ['Mush', 'Juice bar', 'Calle Suipacha esquina Virginio Lema'],
  ['ChaCha', 'Café', 'Calle 15 de Abril'],
  ['Army Box Tarija', 'Gimnasio y deporte', 'Av. Jaime Paz Zamora antes de la Av. España'],
  ['BEFIT Gym', 'Gimnasio y deporte', 'Av. La Paz casi esquina Circunvalación Las Torretas'],
  ['Káva Eco Coffee', 'Cafetería y brunch', 'Av. Víctor Paz frente al monumento (otra sucursal en Av. Los Ceibos y Mario Cossio)'],
  ['Ulu', 'Café', 'Gral Pantoja #665'],
  ['Billarmanía', 'Billar', 'Calle Ingavi, esquina Lazcano'],
  ['Hey Bubble', 'Bubble tea', 'Calle 15 de Abril entre Colón y Daniel Campos'],
  ['Pitza', 'Pizza', 'Calle 15 de Abril entre Sucre y Daniel Campos'],
  ['Burgershop', 'Burgers', 'Av. España entre Heriberto Trigo'],
  ['Bros FC', 'Fútbol', 'Deportivo Maracaná'],
  ['SportLine', 'Calzado', 'Calle Colón pasando la Madrid'],
  ['Rouss Cafe', 'Café', 'Av. German Busch'],
  ['Mimo', 'Repostería', ''],
  ['Capricho', 'Postres y pastelería', 'Plaza Lizardi, Iglesia Catedral'],
  ['Protein Club Nutricel', 'Comida saludable', 'Calle Daniel Campos #448 entre 15 de Abril y Virginio Lema'],
  ['Cheese Cono', 'Comida rápida', 'Calle Daniel Campos'],
  ['Celyn Brunch', 'Café', 'Colón entre Madrid e Ingavi'],
  ['Vulcano', 'Restaurante', 'Calle Ingavi, entre pasaje Pantoja y calle Sevilla'],
];

export const CONTACTO = {
  whatsapp: `https://wa.me/${WHATSAPP_NUMBER}`,
  whatsappTexto: '+591 627 14286',
  email: 'hola@caminaapp.com',
  instagram: 'https://www.instagram.com/camina_app',
  instagramTexto: '@camina_app',
};

// Estado de salida en las tiendas. La fecha no está confirmada: no se publica ninguna.
export const SALIDA = 'Ya disponible en App Store y Google Play';

// Enlaces externos de la portada: siempre a destinos que existen.
export const RUTAS = { comercios: '/comercios', registro: '/registro', login: '/login', guia: '/guia', terminos: '/terminos', privacidad: '/privacidad', eliminar: '/eliminar-cuenta' };

// Links públicos de las tiendas (la app ya está disponible en las dos).
export const TIENDAS: { nombre: 'App Store' | 'Google Play'; url: string | null }[] = [
  { nombre: 'App Store', url: 'https://apps.apple.com/bo/app/id6826526102' },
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
  premiosRouss: '/web/app/premios-rouss.jpg',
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

// Hábito y comunidad: cuatro razones para volver a salir mañana, cada una con su pantalla real.
export const COMUNIDAD = [
  {
    id: 'racha',
    tab: 'Cuida tu racha',
    d: 'Mira tu semana y tu mes. Cada 7 días seguidos con 5.000 pasos o más, ganas 5 Puntos extra.',
    img: '/web/v3/actividad.webp',
    alt: 'Pantalla Actividad de Camina con los pasos de la semana y la racha',
  },
  {
    id: 'grupos',
    tab: 'Camina en grupo',
    d: 'Con tu familia, tus amigos o la oficina. Comparten una meta por semana, un podio y un chat.',
    img: '/web/v3/grupos.webp',
    alt: 'Pantalla Comunidad de Camina con tres grupos y su meta de la semana',
  },
  {
    id: 'ranking',
    tab: 'Sube en el ranking',
    d: 'Tu puesto en todo Camina y entre tus amigos. Se reinicia cada lunes, así que siempre hay revancha.',
    img: '/web/v3/ranking.webp',
    alt: 'Ranking semanal de Camina',
  },
  {
    id: 'insignias',
    tab: 'Colecciona insignias',
    d: 'Una por cada Ruta que completas y por cada local que visitas: Visitante, Habitual y Fan.',
    img: '/web/v3/insignias.webp',
    alt: 'Perfil de Camina con sus insignias',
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
    'Al pagar, pídele al local el código de la Ruta y escríbelo en la app estando ahí. Tu visita se suma a tu Ruta al instante.',
  ],
] as const;
