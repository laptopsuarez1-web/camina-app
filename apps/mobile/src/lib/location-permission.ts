import * as Location from 'expo-location';
import { oneAtATime } from '@/lib/permission-queue';
import { withTimeout } from '@/lib/with-timeout';

// El permiso de ubicación también espera su turno. Si se pedía a la vez que otro (pasos, avisos), Android contestaba uno
// solo y el otro quedaba esperando para siempre: desde ahí ningún permiso más de la app respondía (así quedaba muerto el
// botón «Contar con mi teléfono»). Con tope: si la ventana no contesta, se devuelve lo que diga el teléfono ahora.
const TIMEOUT_MS = 30_000;

export async function requestLocationPermission(): Promise<Location.LocationPermissionResponse> {
  const r = await oneAtATime(() => withTimeout(Location.requestForegroundPermissionsAsync(), TIMEOUT_MS, null)).catch(() => null);
  return r ?? Location.getForegroundPermissionsAsync();
}
