// Pasos en Android: qué tiene el teléfono y qué se le pide a la persona. Todo aquí es lógica pura (se prueba en Node).
//
// Camina se conecta DIRECTO con Health Connect (nunca con Google Fit). Pero Health Connect solo GUARDA pasos:
//  - En Android 14 o más, con el sistema al día, Health Connect los cuenta solo apenas una app tiene el permiso de Pasos.
//  - En Android 13 o menos, solo tiene los que le escribe otra app (Samsung Health, Fitbit, Google Fit...).
// Por eso Camina además usa el contador de pasos del propio teléfono (un permiso, «Actividad física», y nada que
// instalar). Se muestra el que tenga más. Ya no se manda a nadie a instalar Google Fit: se está dejando de usar y,
// como Camina no puede ver si está instalada, lo pedía aunque la persona ya la tuviera.

export type AndroidStepsSetup =
  | 'checking'
  | 'needs-system' // Health Connect no está instalado (Android 13 o menos)
  | 'needs-update' // Health Connect está instalado pero hay que actualizarlo
  | 'needs-permission' // Health Connect listo, falta el permiso de Pasos para Camina
  | 'needs-source' // permiso dado, pero no hay pasos guardados todavía
  | 'active'
  | 'error';

export type SetupProbe = {
  sdk: 'available' | 'unavailable' | 'update-required';
  granted: boolean;
  hasRecentSteps: boolean;
  failed?: boolean;
};

export function resolveAndroidSetup(p: SetupProbe | null): AndroidStepsSetup {
  if (!p) return 'checking';
  if (p.failed) return 'error';
  if (p.sdk === 'update-required') return 'needs-update';
  if (p.sdk !== 'available') return 'needs-system';
  if (!p.granted) return 'needs-permission';
  if (!p.hasRecentSteps) return 'needs-source';
  return 'active';
}

export const HEALTH_CONNECT_PACKAGE = 'com.google.android.apps.healthdata';
// Cuántos días atrás se busca algún registro para saber si Health Connect está guardando pasos.
export const SOURCE_LOOKBACK_DAYS = 7;
// Desde Android 14 (API 34) Health Connect viene con el sistema: no se instala desde la Play Store.
export const HC_BUILT_IN_API = 34;

// Play Store: el enlace oficial para instalar o actualizar Health Connect (abre su bienvenida al terminar).
export function healthConnectStoreUrl(): { market: string; web: string } {
  const q = `id=${HEALTH_CONNECT_PACKAGE}&url=healthconnect%3A%2F%2Fonboarding`;
  return { market: `market://details?${q}`, web: `https://play.google.com/store/apps/details?${q}` };
}

// ---------- Qué hace el botón «Tus pasos» (Permisos y Perfil) ----------
export type CounterState = 'checking' | 'unavailable' | 'needs-permission' | 'blocked' | 'active';

export type ActivationStep =
  | 'done' // ya cuenta: nada que pedir
  | 'counter' // pedir «Actividad física» para el contador del teléfono
  | 'app-settings' // el permiso quedó bloqueado: abrir los ajustes de Camina
  | 'hc-permission' // pedir el permiso de Pasos en Health Connect
  | 'hc-install' // instalar Health Connect (Android 13 o menos, sin contador)
  | 'hc-update' // actualizar Health Connect
  | 'hc-settings'; // abrir Health Connect (activar Pasos, revisar fuentes)

// «Listo» = Camina ya puede contar: con el contador del teléfono o con Health Connect que de verdad tiene pasos.
export function stepsReady(setup: AndroidStepsSetup, counter: CounterState): boolean {
  return counter === 'active' || setup === 'active';
}

// Primer paso que falta. El contador va primero porque siempre sirve y es un solo «Permitir».
export function nextActivationStep(setup: AndroidStepsSetup, counter: CounterState, api: number): ActivationStep {
  if (stepsReady(setup, counter)) return 'done';
  if (counter === 'needs-permission') return 'counter';
  if (counter === 'blocked') return 'app-settings';
  // Sin contador (teléfono sin sensor de pasos o versión vieja de la app): solo queda Health Connect.
  switch (setup) {
    case 'needs-permission':
    case 'error':
    case 'checking':
      return 'hc-permission';
    case 'needs-update':
      return 'hc-update';
    case 'needs-system':
      return api >= HC_BUILT_IN_API ? 'hc-settings' : 'hc-install';
    default:
      return 'hc-settings';
  }
}

// Después de activar el contador, ¿vale la pena pedir también Health Connect? Sí si está y falta el permiso:
// suma relojes y Samsung Health, y en Android 14+ hace que Health Connect cuente pasos solo.
export function shouldAlsoAskHealthConnect(setup: AndroidStepsSetup): boolean {
  return setup === 'needs-permission';
}

// ---------- Aviso de Inicio ----------
export type HcState = 'checking' | 'not-installed' | 'needs-update' | 'denied' | 'error' | 'ok';
export type NoticeAction = ActivationStep | 'retry' | 'battery-settings';
export type StepsNotice = {
  kind: 'counter' | 'counter-blocked' | 'counter-ready' | 'hc-background' | 'hc-error' | 'hc-install' | 'hc-update' | 'hc-permission' | 'hc-empty';
  title: string;
  body: string;
  primary?: { label: string; action: NoticeAction };
  secondary?: { label: string; action: NoticeAction }[];
  detail?: string | null;
};

export type NoticeInput = {
  api: number;
  hc: HcState;
  hcErrorKind?: 'service' | 'permission' | 'other' | null;
  hcErrorDetail?: string | null;
  counter: CounterState;
  steps: number; // pasos de hoy que ya se ven (el mayor de Health Connect y el contador)
  hour: number; // hora de Bolivia
};

// A lo sumo un aviso, con un solo botón principal que siempre hace algo. null = no hace falta nada.
export function androidStepsNotice(i: NoticeInput): StepsNotice | null {
  // Con solo el contador del teléfono, lo caminado con Camina cerrada se pierde en muchos celulares. En Android 14+
  // Health Connect sigue contando si Camina tiene el permiso de Pasos, así que se ofrece aunque ya se vean pasos.
  if (i.counter === 'active' && i.hc === 'denied' && i.api >= HC_BUILT_IN_API) {
    return {
      kind: 'hc-background',
      title: 'Cuenta también con Camina cerrada',
      body: 'Permite que Camina lea tus Pasos en Health Connect (ya viene en tu celular). Así tu teléfono sigue contando aunque no abras la app.',
      primary: { label: 'Activar', action: 'hc-permission' },
    };
  }
  if (i.steps > 0) return null;
  // Recién pasada la medianoche 0 pasos es verdad: si Health Connect responde bien, no se molesta antes de las 9.
  if (i.hc === 'ok' && i.hour < 9 && i.counter !== 'needs-permission' && i.counter !== 'blocked') return null;

  if (i.counter === 'active') {
    return {
      kind: 'counter-ready',
      title: 'Listo, Camina ya cuenta tus pasos',
      body: 'Usa el contador de tu teléfono. Camina un rato y vuelve a abrir la app: tus pasos aparecen aquí. Ábrela todos los días para que se sumen tus Puntos.',
    };
  }
  if (i.counter === 'needs-permission') {
    return {
      kind: 'counter',
      title: 'Activa el conteo de pasos',
      body: 'Camina cuenta tus pasos con el contador de tu teléfono. No hace falta instalar nada: toca el botón y elige «Permitir».',
      primary: { label: 'Contar con mi teléfono', action: 'counter' },
    };
  }
  if (i.counter === 'blocked') {
    return {
      kind: 'counter-blocked',
      title: 'Falta un permiso',
      body: 'Tu teléfono ya no muestra el aviso. Toca «Abrir ajustes» > Permisos > Actividad física y elige «Permitir».',
      primary: { label: 'Abrir ajustes', action: 'app-settings' },
    };
  }
  if (i.counter === 'checking') return null;

  // Sin contador en este teléfono: todo depende de Health Connect.
  switch (i.hc) {
    case 'checking':
      return null;
    case 'error':
      return {
        kind: 'hc-error',
        title: 'No pudimos leer tus pasos',
        body:
          i.hcErrorKind === 'service'
            ? 'Tu celular está apagando Health Connect. Deja Health Connect y Camina «sin restricciones» en los ajustes de batería y toca Reintentar.'
            : 'Health Connect no le respondió a Camina. Toca Reintentar; si sigue, abre Health Connect y revisa que Camina tenga el permiso de Pasos.',
        detail: i.hcErrorDetail ?? null,
        primary: { label: 'Reintentar', action: 'retry' },
        secondary: [
          ...(i.hcErrorKind === 'service' ? [{ label: 'Ajustes de batería', action: 'battery-settings' as const }] : []),
          { label: 'Abrir Health Connect', action: 'hc-settings' },
        ],
      };
    case 'needs-update':
      return {
        kind: 'hc-update',
        title: 'Actualiza Health Connect',
        body: 'Ya lo tienes, pero necesita actualizarse en la Play Store para pasarle tus pasos a Camina.',
        primary: { label: 'Actualizar', action: 'hc-update' },
      };
    case 'not-installed':
      return i.api >= HC_BUILT_IN_API
        ? {
            kind: 'hc-install',
            title: 'Activa Health Connect',
            body: 'Viene con tu Android, en Ajustes. Ábrelo, revisa que esté activo y vuelve a Camina.',
            primary: { label: 'Abrir Health Connect', action: 'hc-settings' },
          }
        : {
            kind: 'hc-install',
            title: 'Instala Health Connect',
            body: 'Es la app de Google que le pasa tus pasos a Camina. Es gratis y se instala una sola vez.',
            primary: { label: 'Instalar Health Connect', action: 'hc-install' },
          };
    case 'denied':
      return {
        kind: 'hc-permission',
        title: 'Dale permiso a Camina',
        body: 'Permite que Camina lea tus Pasos en Health Connect. Sin eso no sumas Puntos.',
        primary: { label: 'Dar permiso', action: 'hc-permission' },
      };
    case 'ok':
      return {
        kind: 'hc-empty',
        title: 'Health Connect no tiene pasos de hoy',
        body:
          i.api >= HC_BUILT_IN_API
            ? 'Abre Health Connect > Dispositivos > este teléfono y activa Pasos. Si no aparece, actualiza el sistema del teléfono.'
            : 'Abre la app que cuenta tus pasos (Samsung Health, Fitbit u otra) y activa que comparta Pasos con Health Connect.',
        primary: { label: 'Abrir Health Connect', action: 'hc-settings' },
      };
  }
}
