// Cámara del mapa 3D de la ciudad. Los mosaicos (caminaapp.com/app-mapa) ya traen los edificios levantados para esta
// inclinación y con el norte arriba, así que la cámara siempre va a TILT grados y sin girar.
export type LL = { latitude: number; longitude: number };
export type Pad = { top: number; right: number; bottom: number; left: number };

export const TILT = 50;
export const MAP_BG = '#1f1250';
export const CITY_TILES = 'https://caminaapp.com/app-mapa/v1/{z}/{x}/{y}.webp';
export const TILE_MIN_Z = 13;
export const TILE_MAX_Z = 18; // el 18 cubre solo el centro
const DETAIL_Z = 17; // hasta acá está toda la ciudad

// Zona con mosaicos: Tarija.
const CITY = { west: -64.785, south: -21.575, east: -64.67, north: -21.5 };
export const inCity = (lat: number, lng: number) => lat > CITY.south && lat < CITY.north && lng > CITY.west && lng < CITY.east;

const RAD = Math.PI / 180;
const COS = Math.cos(TILT * RAD);
const SIN = Math.sin(TILT * RAD);
// Distancia de la cámara para un ángulo de visión de 30°, el mismo que usa el mapa de Google. En las tarjetas bajitas
// se aleja un poco más: tan cerca, las calles de adelante se deformaban.
export const lens = (height: number) => Math.max(height, 460) / 2 / Math.tan(15 * RAD);

// Posición en el mundo (0 a 1) y vuelta.
export const worldX = (lng: number) => (lng + 180) / 360;
export const worldY = (lat: number) => (1 - Math.log(Math.tan(lat * RAD) + 1 / Math.cos(lat * RAD)) / Math.PI) / 2;
const toLat = (y: number) => (2 * Math.atan(Math.exp(Math.PI * (1 - 2 * y))) - Math.PI / 2) / RAD;

export type Camera3D = { center: LL; zoom: number };

// De coordenadas a píxeles de pantalla, con la perspectiva del mapa inclinado.
export function projector(cam: Camera3D, width: number, height: number) {
  const scale = 256 * 2 ** cam.zoom;
  const cx = worldX(cam.center.longitude);
  const cy = worldY(cam.center.latitude);
  const p = lens(height);
  return (lat: number, lng: number) => {
    const gx = (worldX(lng) - cx) * scale;
    const gy = (worldY(lat) - cy) * scale;
    const s = p / Math.max(p * 0.1, p - gy * SIN);
    return { x: width / 2 + gx * s, y: height / 2 + gy * COS * s };
  };
}

// Franja del suelo que entra en pantalla, en píxeles del mapa sin inclinar, medida desde el centro.
export function groundView(width: number, height: number) {
  const p = lens(height);
  const at = (y: number) => y / (COS + (y * SIN) / p);
  const top = at(-height / 2);
  const bottom = at(height / 2);
  return { top, bottom, half: (width / 2) * ((p - top * SIN) / p) };
}

export const zoomForDelta = (latitudeDelta: number, height: number, lat = -21.53) =>
  Math.log2((height * 360 * Math.cos(lat * RAD)) / (256 * latitudeDelta));
export const deltaForZoom = (zoom: number, height: number, lat = -21.53) => (height * 360 * Math.cos(lat * RAD)) / (256 * 2 ** zoom);

// Sube lo que se ve `up` píxeles (para que los pines no queden detrás de un botón de abajo).
export const raised = (cam: Camera3D, up: number): Camera3D => ({
  zoom: cam.zoom,
  center: { latitude: toLat(worldY(cam.center.latitude) + up / COS / (256 * 2 ** cam.zoom)), longitude: cam.center.longitude },
});

// La cámara más cercana en la que entran todos los puntos dentro del hueco libre de la pantalla.
export function fitCamera(points: LL[], width: number, height: number, pad: Pad, maxZoom = 17): Camera3D {
  const lats = points.map((q) => q.latitude);
  const lngs = points.map((q) => q.longitude);
  const start = { latitude: (Math.max(...lats) + Math.min(...lats)) / 2, longitude: (Math.max(...lngs) + Math.min(...lngs)) / 2 };
  const free = { w: Math.max(40, width - pad.left - pad.right), h: Math.max(40, height - pad.top - pad.bottom) };
  const target = { x: pad.left + free.w / 2, y: pad.top + free.h / 2 };
  let cam: Camera3D = { center: start, zoom: maxZoom };
  for (let zoom = maxZoom; zoom >= 12; zoom -= 0.1) {
    cam = { center: start, zoom };
    let box = { w: 0, h: 0 };
    // Se corre el centro hasta que los puntos queden en el medio del hueco (con perspectiva hacen falta unas pasadas).
    for (let i = 0; i < 6; i++) {
      const at = projector(cam, width, height);
      const px = points.map((q) => at(q.latitude, q.longitude));
      const xs = px.map((q) => q.x);
      const ys = px.map((q) => q.y);
      box = { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
      const scale = 256 * 2 ** zoom;
      const dx = (Math.max(...xs) + Math.min(...xs)) / 2 - target.x;
      const dy = ((Math.max(...ys) + Math.min(...ys)) / 2 - target.y) / COS;
      cam = { zoom, center: { latitude: toLat(worldY(cam.center.latitude) + dy / scale), longitude: cam.center.longitude + (dx / scale) * 360 } };
    }
    if (box.w <= free.w && box.h <= free.h) break;
  }
  return cam;
}

// La misma cámara, en el formato del mapa de Google del teléfono.
export const googleCamera = (cam: Camera3D) => ({ center: cam.center, zoom: cam.zoom, pitch: TILT, heading: 0, altitude: 0 });

export type Tile = { key: string; uri: string; left: number; top: number; size: number };
// Mosaicos que hacen falta para llenar la vista, con su lugar respecto del centro de la caja.
export function visibleTiles(cam: Camera3D, width: number, height: number): Tile[] {
  const z = Math.max(TILE_MIN_Z, Math.min(DETAIL_Z, Math.round(cam.zoom + 0.15)));
  const size = 256 * 2 ** (cam.zoom - z);
  const n = 2 ** z;
  const cx = worldX(cam.center.longitude) * n;
  const cy = worldY(cam.center.latitude) * n;
  const g = groundView(width, height);
  const box = { x0: worldX(CITY.west) * n, x1: worldX(CITY.east) * n, y0: worldY(CITY.north) * n, y1: worldY(CITY.south) * n };
  const out: Tile[] = [];
  for (let y = Math.floor(cy + g.top / size); y <= Math.floor(cy + g.bottom / size); y++) {
    // Cada fila pide solo lo que se ve a esa distancia: lejos entra más ciudad a los costados.
    const far = Math.min(0, Math.max(g.top, (y - cy) * size));
    const half = (width / 2) * (1 - (far * SIN) / lens(height));
    for (let x = Math.floor(cx - half / size); x <= Math.floor(cx + half / size); x++) {
      if (x + 1 < box.x0 || x > box.x1 || y + 1 < box.y0 || y > box.y1) continue;
      out.push({
        key: `${z}/${x}/${y}`,
        uri: CITY_TILES.replace('{z}', `${z}`).replace('{x}', `${x}`).replace('{y}', `${y}`),
        left: width / 2 + (x - cx) * size, top: height / 2 + (y - cy) * size, size,
      });
    }
  }
  return out;
}
