// Summer Tarija: las 6 fiestas del 26 al 31 de diciembre de 2026, donde los pasos valen doble.
// El x2 de cada fiesta es una fila de boost_places de ese día cuya dirección empieza con «Fiesta Summer». Si está
// cargada, el lugar, el punto del mapa y el horario salen de ahí: así se corrigen sin actualizar la app.
import { boliviaDay } from '@/lib/bolivia';

export type Spot = { name: string; lat: number; lng: number };
export type Party = {
  date: string; day: number; wd: string; weekday: string; name: string; venue: string | null; address?: string;
  look: string; lookNote?: string; guest?: string; lat?: number; lng?: number;
  // Fiesta en varios lugares a la vez (la Welcome): lat/lng es el del medio.
  spots?: Spot[];
};

// Puntos de Google Maps de las tres discotecas (códigos Plus 57CQF766+7Q, 57CQF757+R7 y 57CQF775+H4).
const WELCOME_SPOTS: Spot[] = [
  { name: 'Mango', lat: -21.539313, lng: -64.738062 },
  { name: 'Mónaco', lat: -21.540438, lng: -64.736812 },
  { name: 'Greenwood', lat: -21.536063, lng: -64.742188 },
];

export const PARTIES: Party[] = [
  { date: '2026-12-26', day: 26, wd: 'Sáb', weekday: 'Sábado', name: 'Welcome', venue: 'Mango, Mónaco y Greenwood', address: 'En las 3 discotecas', look: 'Casual de noche', lat: -21.539313, lng: -64.738062, spots: WELCOME_SPOTS },
  { date: '2026-12-27', day: 27, wd: 'Dom', weekday: 'Domingo', name: 'Pano Summer', venue: 'Bodegas Kohlberg', look: 'Boho chic', lat: -21.59587, lng: -64.61061 },
  { date: '2026-12-28', day: 28, wd: 'Lun', weekday: 'Lunes', name: 'Color Fest', venue: 'El Viejo Taco', address: 'Av. Héroes del Chaco #777', look: 'Ven de blanco', lookNote: 'Vuelve de todos los colores', guest: 'DJ Reek', lat: -21.54286, lng: -64.70872 },
  { date: '2026-12-29', day: 29, wd: 'Mar', weekday: 'Martes', name: 'Black & White', venue: 'Bodegas Kuhlmann', look: 'Blanco y negro', lat: -21.56609, lng: -64.63051 },
  { date: '2026-12-30', day: 30, wd: 'Mié', weekday: 'Miércoles', name: 'Pool Party', venue: 'Hotel Los Ceibos', look: 'Traje de baño', guest: 'Max Carra', lat: -21.53125, lng: -64.74006 },
  { date: '2026-12-31', day: 31, wd: 'Jue', weekday: 'Jueves', name: 'Año Nuevo', venue: 'Hotel Los Parrales', look: 'Formal', lat: -21.51938, lng: -64.76039 },
];

export const SUMMER_LINKS = {
  instagram: 'https://www.instagram.com/summer.groupbo/',
  tiktok: 'https://www.tiktok.com/@summer.tarija',
  whatsapp: 'https://wa.me/59174167480',
  telefono: '59174167480',
};

// Las entradas se compran por WhatsApp o en el punto de venta: la app no muestra precios. El mensaje ya va escrito.
export const buyUrl = (p?: Party | null) => `${SUMMER_LINKS.whatsapp}?text=${encodeURIComponent(p ? `Hola, quiero entradas para ${p.name}, el ${p.weekday.toLowerCase()} ${p.day} de diciembre.` : 'Hola, quiero entradas para las fiestas Summer.')}`;

// Boletería: la esquina exacta sale del mapa de OpenStreetMap; la dirección y el horario, del Instagram de Summer.
export const SALE_POINT = { address: 'Calle Méndez esq. Virginio Lema', hours: '09:00 a 12:00 y 15:00 a 19:00', lat: -21.5362406, lng: -64.731029 };

// Todo lo de Summer desaparece solo el 1 de enero a mediodía.
const ENDS_AT = Date.parse('2027-01-01T16:00:00Z');
export const isSummerOn = (now: number) => now < ENDS_AT;

// Una fiesta sigue siendo «la de hoy» hasta las 8 de la mañana siguiente.
const partyNight = (now: number) => boliviaDay(new Date(now - 8 * 3600_000));
export const isPartyOver = (p: Party, now: number) => p.date < partyNight(now);
export const currentParty = (now: number) => PARTIES.find((p) => !isPartyOver(p, now)) ?? PARTIES[PARTIES.length - 1];

// Lo que dice la tarjeta de Eventos arriba a la derecha.
export function nextPartyLabel(now: number): { top: string; text: string } {
  const p = currentParty(now);
  const days = Math.round((Date.parse(p.date) - Date.parse(partyNight(now))) / 86400000);
  const calendarDays = Math.round((Date.parse(p.date) - Date.parse(boliviaDay(new Date(now)))) / 86400000);
  if (days <= 0 || calendarDays <= 0) return { top: 'HOY', text: p.name };
  if (calendarDays === 1) return { top: 'MAÑANA', text: p.name };
  return { top: 'EMPIEZA', text: `Este ${p.weekday.toLowerCase()}` };
}

type BoostLike = { name: string; address: string | null; lat: number; lng: number; starts_at: string };
// Una fiesta en varios lugares (la Welcome, en 3 discos) se activa una sola vez y vale para todos (migración 0181).
type Night = { id: string; address: string | null; ends_at: string };
export const sameNight = (a: Night, b: Night) => a.id === b.id || (isSummerBoost(a) && a.address === b.address && a.ends_at === b.ends_at);
// La sesión abierta vista desde un lugar: si es de la misma fiesta, cuenta como activa ahí también.
export function sessionAt<S extends { place_id: string }>(place: Night, session: S | null | undefined, places: Night[] | undefined): S | null {
  const at = session && places?.find((p) => p.id === session.place_id);
  return session && at && sameNight(place, at) ? { ...session, place_id: place.id } : session ?? null;
}

// Hora de una fiesta: «12 AM», «6 AM». En la base empiezan 23:59 (la fiesta se reconoce por el día en que empieza),
// pero son de medianoche a 6: el minuto que falta se redondea y nunca se muestra 23:59.
export function partyHour(iso: string): string {
  const d = new Date(Date.parse(iso) - 4 * 3600_000 + 60_000);
  const m = d.getUTCMinutes() <= 1 ? 0 : d.getUTCMinutes() - 1;
  const h = d.getUTCHours();
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
}

export const isSummerBoost = (b: { address: string | null }) => /^fiesta summer/i.test(b.address ?? '');

export const spotsOf = (p: Party): Spot[] => p.spots ?? (p.lat != null && p.lng != null ? [{ name: p.venue ?? p.name, lat: p.lat, lng: p.lng }] : []);

const metersApart = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => Math.hypot((a.lat - b.lat) * 111_320, (a.lng - b.lng) * 111_320 * Math.cos((a.lat * Math.PI) / 180));
export function nearest<T extends { lat: number; lng: number }>(list: T[], to: { lat: number; lng: number }): T {
  return list.reduce((best, x) => (metersApart(x, to) < metersApart(best, to) ? x : best));
}

export type LiveParty<B> = Party & { boosts: B[] };
export function withBoosts<B extends BoostLike>(places: B[] | undefined): LiveParty<B>[] {
  return PARTIES.map((p) => {
    const boosts = (places ?? []).filter((b) => isSummerBoost(b) && boliviaDay(new Date(b.starts_at)) === p.date);
    // En varios lugares, los puntos son los de la app: una fila lejos de todos (un lugar que se descartó) no cuenta.
    if (p.spots) return { ...p, boosts: boosts.filter((b) => p.spots!.some((s) => metersApart(s, b) < 400)) };
    const b = boosts[0];
    return b ? { ...p, venue: b.name, lat: b.lat, lng: b.lng, boosts: [b] } : { ...p, boosts: [] };
  });
}

// Qué pose del marciano lleva cada lugar en el mapa de Premios: las 3 discos de la Welcome, una distinta cada una.
export const SUMMER_POSES = 4;
export function summerPose(b: BoostLike): number {
  const i = Math.max(0, PARTIES.findIndex((p) => p.date === boliviaDay(new Date(b.starts_at))));
  const spots = PARTIES[i].spots;
  if (!spots) return (i + 2) % SUMMER_POSES;
  return spots.reduce((best, s, n) => (metersApart(s, b) < metersApart(spots[best], b) ? n : best), 0) % SUMMER_POSES;
}

export const directionsUrl = (p: { lat?: number; lng?: number }) => (p.lat == null ? null : `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`);

// Cámara de Google Maps (centro y zoom) para que entren todos los puntos con el mapa girado `heading` grados.
// Se calcula a mano porque `fitToCoordinates` vuelve a poner el norte arriba.
type Pad = { top: number; right: number; bottom: number; left: number };
export function fitCamera(points: { lat: number; lng: number }[], w: number, h: number, pad: Pad, heading = 0) {
  const a = (heading * Math.PI) / 180;
  const turn = (x: number, y: number, r: number) => ({ x: x * Math.cos(r) + y * Math.sin(r), y: -x * Math.sin(r) + y * Math.cos(r) });
  const q = points.map((p) => {
    const sin = Math.sin((p.lat * Math.PI) / 180);
    return turn(((p.lng + 180) / 360) * 256, (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * 256, a);
  });
  const x0 = Math.min(...q.map((c) => c.x)), x1 = Math.max(...q.map((c) => c.x));
  const y0 = Math.min(...q.map((c) => c.y)), y1 = Math.max(...q.map((c) => c.y));
  const zoom = Math.min(16, Math.log2(Math.max(1, w - pad.left - pad.right) / Math.max(x1 - x0, 1e-9)), Math.log2(Math.max(1, h - pad.top - pad.bottom) / Math.max(y1 - y0, 1e-9)));
  const s = 2 ** zoom;
  const c = turn((x0 + x1) / 2 - (pad.left - pad.right) / 2 / s, (y0 + y1) / 2 - (pad.top - pad.bottom) / 2 / s, -a);
  const n = Math.PI - (2 * Math.PI * c.y) / 256;
  return { latitude: (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))), longitude: (c.x / 256) * 360 - 180, zoom, longitudeDelta: (360 * w) / (256 * s) };
}

// Dónde cae un punto en la pantalla con esa cámara (sin inclinar). Sirve para el primer dibujo; después lo dice el mapa.
export function toScreen(p: { lat: number; lng: number }, cam: { latitude: number; longitude: number; zoom: number }, w: number, h: number, heading = 0) {
  const world = (lat: number, lng: number) => {
    const sin = Math.sin((lat * Math.PI) / 180), s = 256 * 2 ** cam.zoom;
    return { x: ((lng + 180) / 360) * s, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * s };
  };
  const o = world(cam.latitude, cam.longitude), q = world(p.lat, p.lng), a = (heading * Math.PI) / 180;
  const dx = q.x - o.x, dy = q.y - o.y;
  return { x: w / 2 + dx * Math.cos(a) + dy * Math.sin(a), y: h / 2 - dx * Math.sin(a) + dy * Math.cos(a) };
}

// Cuánto falta para que los pasos valgan doble en la próxima fiesta. live: ya están valiendo doble.
export function nextDouble(parties: LiveParty<{ starts_at: string; ends_at: string }>[], now: number): { party: Party; live: boolean; days: number; hours: number; minutes: number } | null {
  for (const p of parties) {
    // Sin la fila cargada: de medianoche a 6 de la mañana, hora de Bolivia.
    const start = p.boosts[0] ? Date.parse(p.boosts[0].starts_at) : Date.parse(`${p.date}T23:59:00-04:00`);
    const end = p.boosts[0] ? Date.parse(p.boosts[0].ends_at) : start + 6 * 3600_000 + 60_000;
    if (now >= end) continue;
    const min = Math.max(0, Math.ceil((start - now) / 60_000));
    return { party: p, live: now >= start, days: Math.floor(min / 1440), hours: Math.floor((min % 1440) / 60), minutes: min % 60 };
  }
  return null;
}
