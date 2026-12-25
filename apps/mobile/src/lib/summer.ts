// Summer Tarija: las 6 fiestas del 26 al 31 de diciembre de 2026, donde los pasos valen doble.
// El x2 de cada fiesta es una fila de boost_places de ese día cuya dirección empieza con «Fiesta Summer». Si está
// cargada, el lugar, el punto del mapa y el horario salen de ahí: así se corrigen sin actualizar la app.
import { boliviaDay } from '@/lib/bolivia';

export type Party = {
  date: string; day: number; wd: string; weekday: string; name: string; venue: string | null; address?: string;
  look: string; lookNote?: string; guest?: string; price: number; lat?: number; lng?: number;
};

export const PARTIES: Party[] = [
  { date: '2026-12-26', day: 26, wd: 'Sáb', weekday: 'Sábado', name: 'Welcome', venue: null, look: 'Casual de noche', price: 50 },
  { date: '2026-12-27', day: 27, wd: 'Dom', weekday: 'Domingo', name: 'Pano Summer', venue: 'Bodegas Kohlberg', look: 'Boho chic', price: 250, lat: -21.59587, lng: -64.61061 },
  { date: '2026-12-28', day: 28, wd: 'Lun', weekday: 'Lunes', name: 'Color Fest', venue: 'El Viejo Taco', address: 'Av. Héroes del Chaco #777', look: 'Ven de blanco', lookNote: 'Vuelve de todos los colores', guest: 'DJ Reek', price: 80, lat: -21.54286, lng: -64.70872 },
  { date: '2026-12-29', day: 29, wd: 'Mar', weekday: 'Martes', name: 'Black & White', venue: 'Bodegas Kuhlmann', look: 'Blanco y negro', price: 180, lat: -21.56609, lng: -64.63051 },
  { date: '2026-12-30', day: 30, wd: 'Mié', weekday: 'Miércoles', name: 'Pool Party', venue: 'Hotel Los Ceibos', look: 'Traje de baño', guest: 'Max Carra', price: 150, lat: -21.53125, lng: -64.74006 },
  { date: '2026-12-31', day: 31, wd: 'Jue', weekday: 'Jueves', name: 'Año Nuevo', venue: 'Hotel Los Parrales', look: 'Formal', price: 750, lat: -21.51938, lng: -64.76039 },
];

export const SUMMER_LINKS = {
  entradas: 'https://www.easyticketbo.com/summer26',
  instagram: 'https://www.instagram.com/summer.groupbo/',
  tiktok: 'https://www.tiktok.com/@summer.tarija',
  whatsapp: 'https://wa.me/59164590183',
  telefono: '59164590183',
};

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
export const isSummerBoost = (b: { address: string | null }) => /^fiesta summer/i.test(b.address ?? '');

export type LiveParty<B> = Party & { boost: B | null };
export function withBoosts<B extends BoostLike>(places: B[] | undefined): LiveParty<B>[] {
  return PARTIES.map((p) => {
    const boost = places?.find((b) => isSummerBoost(b) && boliviaDay(new Date(b.starts_at)) === p.date) ?? null;
    return boost ? { ...p, venue: boost.name, lat: boost.lat, lng: boost.lng, boost } : { ...p, boost: null };
  });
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
