// «Cómo llegar» adentro del mapa de Summer: el camino por las calles desde donde está la persona. Lo calcula OSRM
// (OpenStreetMap), a pie si es cerca y en auto si es lejos. Solo se manda la ubicación redondeada (unos 100 m), sin
// ningún dato de la cuenta; el primer tramo hasta el punto exacto se une en el teléfono.
import { currentPosition } from '@/hooks/useBoosts';
import { nearest, type Spot } from '@/lib/summer';

export type LatLng = { latitude: number; longitude: number };
export type SummerRoute = { line: LatLng[]; label: string; to: Spot };
export type RouteError = 'sin_ubicacion' | 'sin_camino';

const WALK_UP_TO_M = 1800;
const round = (n: number) => Math.round(n * 1000) / 1000;

function metersBetween(a: LatLng, b: LatLng) {
  const k = 111_320;
  return Math.hypot((a.latitude - b.latitude) * k, (a.longitude - b.longitude) * k * Math.cos((a.latitude * Math.PI) / 180));
}

export function routeLabel(meters: number, seconds: number, walking: boolean) {
  const km = meters / 1000;
  const dist = km < 1 ? `${Math.max(50, Math.round(meters / 50) * 50)} m` : `${km < 10 ? km.toFixed(1).replace('.', ',') : Math.round(km)} km`;
  const min = Math.max(1, Math.round(seconds / 60));
  const time = min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`;
  return `${dist} · ${time} ${walking ? 'a pie' : 'en auto'}`;
}

// Con varios lugares (la Welcome), lleva al más cercano.
export async function routeTo(spots: Spot[]): Promise<SummerRoute | RouteError> {
  const pos = await currentPosition(true);
  if (!pos) return 'sin_ubicacion';
  const from = { latitude: pos.latitude, longitude: pos.longitude };
  const spot = nearest(spots, { lat: from.latitude, lng: from.longitude });
  const to = { latitude: spot.lat, longitude: spot.lng };
  const walking = metersBetween(from, to) <= WALK_UP_TO_M;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(`https://routing.openstreetmap.de/${walking ? 'routed-foot' : 'routed-car'}/route/v1/driving/${round(from.longitude)},${round(from.latitude)};${to.longitude},${to.latitude}?overview=full&geometries=geojson`, { signal: ctrl.signal });
    const r = (await res.json())?.routes?.[0] as { distance: number; duration: number; geometry: { coordinates: [number, number][] } } | undefined;
    if (!r || r.geometry.coordinates.length < 2) return 'sin_camino';
    return {
      line: [from, ...r.geometry.coordinates.map(([longitude, latitude]) => ({ latitude, longitude })), to],
      label: `${spots.length > 1 ? `${spot.name} · ` : ''}${routeLabel(r.distance, r.duration, walking)}`,
      to: spot,
    };
  } catch {
    return 'sin_camino';
  } finally {
    clearTimeout(t);
  }
}
