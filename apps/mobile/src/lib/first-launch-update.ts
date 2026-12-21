import { Platform } from 'react-native';
import * as Updates from 'expo-updates';

// Quien baja la app de la tienda recibe el diseño de cuando se hizo esa build. Las mejoras llegan por OTA, pero sin esto
// se aplican recién la SEGUNDA vez que se abre. Si la app arrancó con lo que trae de fábrica, se busca la actualización
// al abrir y, si baja rápido, se reinicia una sola vez para mostrar el diseño actual desde el primer minuto.
// Si tarda más que el límite (internet lenta) no se reinicia: no se corta a quien ya está usando la app; se aplica al próximo arranque.
const MAX_WAIT_MS = 6000;

export async function applyUpdateOnFirstLaunch(): Promise<void> {
  if (Platform.OS === 'web' || __DEV__ || !Updates.isEnabled || !Updates.isEmbeddedLaunch) return;
  try {
    const deadline = Date.now() + MAX_WAIT_MS;
    const check = await Updates.checkForUpdateAsync();
    if (!check.isAvailable) return;
    const fetched = await Updates.fetchUpdateAsync();
    // Ya bajada queda guardada para el próximo arranque; solo se reinicia ahora si todavía estamos en los primeros segundos.
    // Mientras reinicia se ve el morado del splash con la ruedita menta (no la pantalla blanca por defecto), y se funde al volver.
    if (fetched.isNew && Date.now() < deadline) {
      await Updates.reloadAsync({ reloadScreenOptions: { backgroundColor: '#200a52', fade: true, spinner: { enabled: true, color: '#62F0B6', size: 'large' } } });
    }
  } catch {
    // Sin internet o servidor caído: la app sigue como está, sin avisos.
  }
}
