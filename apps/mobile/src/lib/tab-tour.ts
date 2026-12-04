// Globito "Tu perfil está aquí" de Inicio: se muestra una sola vez. (El recorrido de la barra de abajo se reemplazó por la
// bienvenida de app/(auth)/bienvenida.tsx.)
export const PROFILE_HINT_KEY = 'camina_profile_hint_seen';

const listeners = new Set<() => void>();
export function onProfileHintDone(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
export function notifyProfileHintDone() {
  listeners.forEach((fn) => fn());
}
