import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { useEffect } from 'react';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { routeForNotification } from '@/lib/notification-routes';
import { oneAtATime } from '@/lib/permission-queue';

// No hay push notifications reales en simulador/emulador (Apple y Google no
// entregan tokens ahí) ni en Expo Go desde SDK 53 — hace falta development
// build. Ver apps/mobile/README-notifications.md.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

let registered = false;
let askedThisSession = false;
let currentToken: string | null = null;
let lastHandledTap: string | null = null;

export { routeForNotification };

// Abre la pantalla correspondiente cuando se toca un push, también si la app estaba cerrada.
export function useNotificationTaps(enabled: boolean) {
  useEffect(() => {
    // En la web no hay notificaciones push nativas.
    if (!enabled || Platform.OS === 'web') return;
    const open = (response: Notifications.NotificationResponse | null) => {
      if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
      const id = response.notification.request.identifier;
      if (id === lastHandledTap) return;
      lastHandledTap = id;
      const data = response.notification.request.content.data;
      const type = data?.type;
      router.push(routeForNotification(typeof type === 'string' ? type : undefined, data as { group_id?: unknown }) as never);
    };
    // App cerrada: se abrió tocando el push. App abierta o en segundo plano: llega por el listener.
    Notifications.getLastNotificationResponseAsync().then(open).catch(() => undefined);
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [enabled]);
}

// Al cerrar sesión, el teléfono deja de recibir los avisos de esa cuenta.
export async function unregisterPushToken(): Promise<void> {
  const token = currentToken;
  registered = false;
  if (!token) return;
  try {
    // supabase-js no lanza: devuelve { error }. Si falló, se guarda el token para reintentar si vuelve a cerrar sesión.
    const { error } = await supabase.from('push_tokens').delete().eq('token', token);
    if (!error) currentToken = null;
  } catch {
    // Sin conexión: el token se reasigna cuando otra cuenta inicie sesión en este teléfono.
  }
}

// La bienvenida ya mostró el botón de Avisos: si la persona no lo tocó, al entrar a la app no se le abre la ventana del
// sistema por su cuenta (en esa sesión). La tarjeta de Inicio y Perfil siguen ofreciéndolo.
export function skipAutoPushPrompt(): void {
  askedThisSession = true;
}

// `userInitiated`: el pedido viene de un toque de la persona (botón Activar de Perfil o la tarjeta de Inicio), así que
// se saltea la guarda de "ya preguntamos en esta sesión".
export async function registerForPushNotificationsAsync(opts?: { userInitiated?: boolean }): Promise<void> {
  if (registered) return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Camina',
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: '#4FC3A8',
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  // Si ya dijo que no (y el sistema no deja volver a preguntar), no insistimos: se reactiva desde Perfil.
  if (status !== 'granted' && ((!opts?.userInitiated && askedThisSession) || (existing.status === 'denied' && !existing.canAskAgain))) return;
  if (status !== 'granted') {
    // Espera su turno: si se pide junto con el permiso de pasos, Android descarta uno de los dos y no se ve nada.
    try {
      const requested = await oneAtATime(() =>
        Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: true, allowSound: true } }),
      );
      askedThisSession = true;
      status = requested.status;
    } catch {
      // Falló la petición (no la respuesta de la persona): se puede volver a preguntar más tarde.
      return;
    }
  }
  if (status !== 'granted') return;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    // Sin projectId de EAS no se puede pedir el token de Expo push.
    return;
  }

  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    currentToken = token;
    const { error } = await supabase.rpc('register_push_token', {
      p_token: token,
      p_platform: Platform.OS === 'ios' ? 'ios' : 'android',
    });
    if (!error) registered = true;
  } catch {
    // Sin conexión, simulador/emulador (no hay token real ahí), o falla puntual
    // contra el servidor de Expo — se reintenta la próxima vez que se monte el
    // layout autenticado (registered sigue false).
  }
}
