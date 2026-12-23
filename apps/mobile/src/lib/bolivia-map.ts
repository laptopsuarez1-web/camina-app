// El mapa de la app es solo de Bolivia: no se aleja hasta ver el mundo ni se va a otros países.
export type VisibleRegion = { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };

export const BOLIVIA = { south: -22.95, north: -9.6, west: -69.7, east: -57.4 };
const LAT_SPAN = BOLIVIA.north - BOLIVIA.south;
const LNG_SPAN = BOLIVIA.east - BOLIVIA.west;
// Cuánto del borde de la pantalla se mantiene adentro del país. No es 1 para que, al alejar desde Tarija (cerca de la
// frontera), el mapa no se corra de golpe.
const EDGE = 0.7;
// Zoom de Google con el que Bolivia entera entra justo a lo ancho de la pantalla (el mundo mide 256 puntos en zoom 0).
export function boliviaMinZoom(widthPt: number) {
  return Math.max(4, Math.log2((widthPt * 360) / (256 * LNG_SPAN)));
}
export const MAX_ZOOM = 20;

export const inBolivia = (lat: number, lng: number) =>
  lat >= BOLIVIA.south && lat <= BOLIVIA.north && lng >= BOLIVIA.west && lng <= BOLIVIA.east;

function clampAxis(center: number, span: number, lo: number, hi: number) {
  const inset = Math.min((span / 2) * EDGE, (hi - lo) / 2);
  return Math.min(hi - inset, Math.max(lo + inset, center));
}

// Centro al que hay que volver si lo que se ve se salió de Bolivia; null si está bien.
export function backToBolivia(r: VisibleRegion): { latitude: number; longitude: number } | null {
  const latitude = clampAxis(r.latitude, Math.min(r.latitudeDelta, LAT_SPAN * 2), BOLIVIA.south, BOLIVIA.north);
  const longitude = clampAxis(r.longitude, Math.min(r.longitudeDelta, LNG_SPAN * 2), BOLIVIA.west, BOLIVIA.east);
  // Diferencias que casi no se notan no mueven el mapa.
  const off = Math.max(Math.abs(latitude - r.latitude) / r.latitudeDelta, Math.abs(longitude - r.longitude) / r.longitudeDelta);
  return off > 0.03 ? { latitude, longitude } : null;
}
