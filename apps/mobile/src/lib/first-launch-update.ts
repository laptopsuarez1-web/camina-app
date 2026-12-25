import { AppState, Platform } from 'react-native';
import * as Updates from 'expo-updates';

// Las mejoras llegan por OTA, pero sin esto se aplican recién la SEGUNDA vez que se abre la app.
// En cada arranque (recién instalada o no) se busca la actualización y, si hay una nueva y baja rápido,
// se reinicia una sola vez para mostrarla desde la primera apertura.
// Si tarda más que el límite (internet lenta) no se reinicia: no se corta a quien ya está usando la app; se aplica al próximo arranque.
const MAX_WAIT_MS = 6000;

export async function applyUpdateOnFirstLaunch(): Promise<void> {
  if (Platform.OS === 'web' || __DEV__ || !Updates.isEnabled) return;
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

// Muchas veces la app no se cierra: queda en memoria y "abrirla" es solo volver a ella, sin pasar por el arranque.
// Al volver después de un rato fuera se busca igual, para que la mejora aparezca sin cerrar y abrir a mano.
// Con menos tiempo fuera no se toca nada: puede estar en medio de algo (un canje, escribir un mensaje).
const AWAY_MS = 10 * 60 * 1000;

export function watchUpdatesOnResume(): () => void {
  let leftAt: number | null = null;
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'background') leftAt = Date.now();
    else if (state === 'active' && leftAt != null) {
      const away = Date.now() - leftAt;
      leftAt = null;
      if (away >= AWAY_MS) applyUpdateOnFirstLaunch();
    }
  });
  return () => sub.remove();
}
