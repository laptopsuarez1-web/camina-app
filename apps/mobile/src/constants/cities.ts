// Ciudades de Camina. Tarija es la de lanzamiento; las demás quedan listas para cuando se abran.
// El centro de cada una se usa para ubicar el mapa cuando la persona no da permiso de ubicación.
export const DEFAULT_CITY = 'Tarija';

// Fecha en que Camina llega a las demás ciudades (1 de febrero de 2027, 00:00 hora de Bolivia = 04:00 UTC).
// Para moverla basta cambiar esta línea. Mientras no llegue, quien elija otra ciudad ve «Próximamente» y no suma pasos ni Puntos.
export const NEXT_CITIES_LAUNCH = '2027-02-01T04:00:00Z';

// Ciudades con fecha: ven «Camina llega pronto a …» con cuenta regresiva. Las demás ven solo «Muy pronto».
// Clave = nombre en la base (tabla cities); valor = nombre corto para mostrar.
export const COUNTDOWN_CITIES: Record<string, string> = { 'Santa Cruz de la Sierra': 'Santa Cruz', 'La Paz': 'La Paz', Cochabamba: 'Cochabamba' };

// Orden al elegir ciudad en el registro: primero las grandes, después el resto de Bolivia.
export const CITY_ORDER = ['Tarija', 'Santa Cruz de la Sierra', 'La Paz', 'Cochabamba'];
export const cityLabel = (c: string) => (c === 'Santa Cruz de la Sierra' ? 'Santa Cruz' : c);

const CENTERS: Record<string, { latitude: number; longitude: number }> = {
  Tarija: { latitude: -21.5355, longitude: -64.7296 },
  'Santa Cruz': { latitude: -17.7833, longitude: -63.1821 },
  'La Paz': { latitude: -16.4897, longitude: -68.1193 },
  Cochabamba: { latitude: -17.3895, longitude: -66.1568 },
};

// Región del mapa centrada en la ciudad (si no se conoce la ciudad, la de lanzamiento).
export function cityRegion(city?: string | null) {
  const c = CENTERS[city ?? DEFAULT_CITY] ?? CENTERS[DEFAULT_CITY];
  return { ...c, latitudeDelta: 0.045, longitudeDelta: 0.045 };
}
