import { Linking, Platform } from 'react-native';
import {
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  openHealthConnectSettings,
  readRecords,
  requestPermission,
  SdkAvailabilityStatus,
} from 'react-native-health-connect';
import { oneAtATime } from '@/lib/permission-queue';
import { withTimeout, TIMED_OUT } from '@/lib/with-timeout';
import { requestSensorPermission, sensorStatus } from '@/lib/sensor-steps';
import {
  healthConnectStoreUrl,
  nextActivationStep,
  resolveAndroidSetup,
  shouldAlsoAskHealthConnect,
  SOURCE_LOOKBACK_DAYS,
  type ActivationStep,
  type AndroidStepsSetup,
  type CounterState,
  type NoticeAction,
  type SetupProbe,
} from '@/lib/android-steps-setup';

// Health Connect a veces no contesta (servicio dormido por la batería, ventana cerrada a la fuerza): ninguna consulta
// puede dejar la pantalla esperando para siempre.
const QUERY_TIMEOUT_MS = 6000;
// La ventana de permisos de Health Connect es una pantalla entera: se le da tiempo a la persona para decidir.
const PERMISSION_TIMEOUT_MS = 60_000;

function timed<T>(p: Promise<T>, ms = QUERY_TIMEOUT_MS): Promise<T> {
  return withTimeout(p, ms).then((v) => {
    if (v === TIMED_OUT) throw new Error('Health Connect no respondió a tiempo');
    return v as T;
  });
}

export function androidApiLevel(): number {
  return typeof Platform.Version === 'number' ? Platform.Version : Number(Platform.Version) || 0;
}

// Estado del SDK sin pedir nada: instalado y al día, para actualizar, o no está.
export async function healthConnectSdk(): Promise<SetupProbe['sdk']> {
  const status = await timed(getSdkStatus());
  if (status === SdkAvailabilityStatus.SDK_AVAILABLE) return 'available';
  if (status === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) return 'update-required';
  return 'unavailable';
}

// ¿Camina ya tiene el permiso de leer Pasos? Sin abrir ninguna ventana.
export async function healthConnectGranted(): Promise<boolean> {
  if (!(await timed(initialize()))) return false;
  const perms = await timed(getGrantedPermissions());
  return perms.some((p) => 'recordType' in p && p.recordType === 'Steps' && p.accessType === 'read');
}

// Mira, sin pedir nada, en qué punto está Health Connect (solo Android).
export async function probeAndroidSetup(): Promise<AndroidStepsSetup> {
  try {
    const sdk = await healthConnectSdk();
    if (sdk !== 'available') return resolveAndroidSetup({ sdk, granted: false, hasRecentSteps: false });
    if (!(await timed(initialize()))) return resolveAndroidSetup({ sdk: 'unavailable', granted: false, hasRecentSteps: false });
    const granted = await healthConnectGranted();
    if (!granted) return resolveAndroidSetup({ sdk, granted, hasRecentSteps: false });
    const from = new Date(Date.now() - SOURCE_LOOKBACK_DAYS * 86_400_000);
    const page = await timed(
      readRecords('Steps', {
        timeRangeFilter: { operator: 'between', startTime: from.toISOString(), endTime: new Date().toISOString() },
        pageSize: 1,
      }),
    );
    return resolveAndroidSetup({ sdk, granted, hasRecentSteps: page.records.length > 0 });
  } catch {
    return resolveAndroidSetup({ sdk: 'available', granted: false, hasRecentSteps: false, failed: true });
  }
}

// Abre la hoja de permisos de Health Connect. Devuelve true si Camina quedó con permiso de leer Pasos.
// Si la ventana nunca contesta, se mira el permiso de nuevo en vez de quedarse esperando.
export async function requestStepsPermission(): Promise<boolean> {
  await timed(initialize());
  const answer = await oneAtATime(() =>
    withTimeout(requestPermission([{ accessType: 'read', recordType: 'Steps' }]), PERMISSION_TIMEOUT_MS),
  ).catch(() => TIMED_OUT);
  if (answer !== TIMED_OUT && Array.isArray(answer) && answer.some((p) => 'recordType' in p && p.recordType === 'Steps')) return true;
  return healthConnectGranted().catch(() => false);
}

function openUrl(market: string, web: string) {
  Linking.openURL(market).catch(() => Linking.openURL(web).catch(() => {}));
}

function openHealthConnect() {
  try {
    openHealthConnectSettings();
  } catch {
    Linking.openSettings().catch(() => {});
  }
}

// Hace un paso de la activación. Devuelve lo que pasó con el contador (para mostrar «Listo» o llevar a Ajustes).
export async function runStepsAction(action: NoticeAction): Promise<'ok' | 'blocked' | 'denied' | 'opened'> {
  switch (action) {
    case 'done':
      return 'ok';
    case 'counter': {
      const r = await requestSensorPermission();
      if (r === 'granted') return 'ok';
      if (r === 'blocked') {
        Linking.openSettings().catch(() => {});
        return 'blocked';
      }
      return 'denied';
    }
    case 'app-settings':
      Linking.openSettings().catch(() => {});
      return 'opened';
    case 'hc-permission':
      if (await requestStepsPermission().catch(() => false)) return 'ok';
      // Negado antes dos veces: Health Connect ya no muestra su ventana, el permiso se da en sus ajustes.
      openHealthConnect();
      return 'opened';
    case 'hc-install':
    case 'hc-update': {
      const { market, web } = healthConnectStoreUrl();
      openUrl(market, web);
      return 'opened';
    }
    case 'hc-settings':
      openHealthConnect();
      return 'opened';
    case 'battery-settings':
      Linking.sendIntent('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS').catch(() => Linking.openSettings().catch(() => {}));
      return 'opened';
    case 'retry':
      return 'ok';
  }
}

export type AndroidStepsState = { setup: AndroidStepsSetup; counter: CounterState; step: ActivationStep };

export async function androidStepsState(): Promise<AndroidStepsState> {
  const [setup, counter] = await Promise.all([probeAndroidSetup(), sensorStatus().catch((): CounterState => 'unavailable')]);
  return { setup, counter, step: nextActivationStep(setup, counter, androidApiLevel()) };
}

// El botón «Tus pasos» (Permisos y Perfil): hace lo que falta, en orden, y nunca se queda trabado.
// 1) contador del teléfono («Actividad física»); 2) si Health Connect está y falta su permiso, también se pide
// (suma relojes y Samsung Health; en Android 14+ hace que Health Connect cuente pasos solo).
export async function activateAndroidSteps(): Promise<AndroidStepsState> {
  const before = await androidStepsState();
  if (before.step !== 'done') {
    const r = await runStepsAction(before.step);
    if (before.step === 'counter' && r === 'ok' && shouldAlsoAskHealthConnect(before.setup)) {
      await requestStepsPermission().catch(() => false);
    }
  } else if (shouldAlsoAskHealthConnect(before.setup)) {
    await requestStepsPermission().catch(() => false);
  }
  return androidStepsState();
}
