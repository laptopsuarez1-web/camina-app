import AsyncStorage from '@react-native-async-storage/async-storage';
import { PermissionsAndroid, Platform } from 'react-native';
import { Pedometer } from 'expo-sensors';
import StepCounter from '../../modules/step-counter';
import { boliviaDay, boliviaStartOfDay } from '@/lib/bolivia';
import { applyReading, EMPTY_SENSOR_STATE, type SensorState } from '@/lib/sensor-steps-math';
import { oneAtATime } from '@/lib/permission-queue';
import { withTimeout } from '@/lib/with-timeout';

// Pasos con el contador del propio teléfono (solo Android). Sirve cuando Health Connect está vacío porque ninguna app
// (Google Fit, Samsung Health...) le escribe pasos: el contador funciona siempre y nadie lo edita a mano.
// En iPhone, en la web o en versiones de la app sin el módulo nativo, todo esto devuelve 'unavailable' / null.
export type SensorStatus = 'unavailable' | 'needs-permission' | 'blocked' | 'active';

const KEY = 'camina_sensor_steps_v1';
// El teléfono dijo «no volver a preguntar»: el botón lleva directo a Ajustes en vez de no hacer nada.
const BLOCKED_KEY = 'camina_sensor_permission_blocked';
const READ_TIMEOUT_MS = 4000;
// El aviso del sistema queda abierto mientras la persona lo lee: el tope es generoso. Si se pasa, se vuelve a mirar
// el permiso (la pantalla también lo mira al volver a Camina).
const REQUEST_TIMEOUT_MS = 25_000;
const ACTIVITY = 'android.permission.ACTIVITY_RECOGNITION';
const FNS = { dayOf: (ms: number) => boliviaDay(new Date(ms)), startOfDay: (ms: number) => boliviaStartOfDay(new Date(ms)).getTime() };

function supported(): boolean {
  if (Platform.OS !== 'android' || !StepCounter) return false;
  try {
    return StepCounter.isAvailable();
  } catch {
    return false;
  }
}

// Antes de Android 10 el permiso de actividad física no existe: el contador se puede leer sin pedir nada.
function needsRuntimePermission(): boolean {
  return typeof Platform.Version !== 'number' || Platform.Version >= 29;
}

async function hasActivityPermission(): Promise<boolean> {
  if (!needsRuntimePermission()) return true;
  try {
    return await PermissionsAndroid.check(ACTIVITY as never);
  } catch {
    const perm = await Pedometer.getPermissionsAsync().catch(() => null);
    return perm?.granted === true;
  }
}

export async function sensorStatus(): Promise<SensorStatus> {
  if (!supported()) return 'unavailable';
  if (await hasActivityPermission()) return 'active';
  const blocked = await AsyncStorage.getItem(BLOCKED_KEY).catch(() => null);
  return blocked ? 'blocked' : 'needs-permission';
}

// Pide el permiso de «Actividad física». 'granted' si quedó dado; 'blocked' si el teléfono ya no deja preguntar
// (hay que activarlo en Ajustes); 'denied' si se negó ahora o la petición falló.
//
// Se pide con PermissionsAndroid (de React Native) y no con el de Expo: el de Expo guarda una sola petición «en curso»
// y, si una anterior nunca volvió (pasa al cruzarse con Health Connect o con el aviso de notificaciones), todas las
// siguientes quedan en cola para siempre. Eso era el botón «Contar con mi teléfono» que no hacía nada.
export type SensorPermissionResult = 'granted' | 'blocked' | 'denied';
export async function requestSensorPermission(): Promise<SensorPermissionResult> {
  if (!supported()) return 'denied';
  if (await hasActivityPermission()) return 'granted';
  let answer: string | null = null;
  try {
    const r = await oneAtATime(() => withTimeout(PermissionsAndroid.request(ACTIVITY as never), REQUEST_TIMEOUT_MS, null));
    answer = r == null ? null : String(r);
  } catch {
    // Sin la ventana de React Native: se intenta con la de Expo, también con tope.
    const perm = await withTimeout(Pedometer.requestPermissionsAsync(), REQUEST_TIMEOUT_MS, null).catch(() => null);
    if (perm) answer = perm.granted ? 'granted' : perm.canAskAgain === false ? 'never_ask_again' : 'denied';
  }
  // Manda lo que dice el teléfono ahora (algunos Android devuelven «no» aunque se aceptó).
  if (await hasActivityPermission()) {
    await AsyncStorage.removeItem(BLOCKED_KEY).catch(() => {});
    return 'granted';
  }
  if (answer === 'never_ask_again') {
    await AsyncStorage.setItem(BLOCKED_KEY, '1').catch(() => {});
    return 'blocked';
  }
  // Ya estaba marcado como bloqueado y otra vez no apareció nada: también va a Ajustes.
  if (await AsyncStorage.getItem(BLOCKED_KEY).catch(() => null)) return 'blocked';
  return 'denied';
}

// Programa la lectura periódica nativa (versiones de la app sin ella: no hace nada).
let scheduled = false;
function scheduleBackgroundReadings(): void {
  if (scheduled) return;
  try {
    if (typeof StepCounter?.scheduleBackground === 'function') scheduled = StepCounter.scheduleBackground();
  } catch {
    // sin segundo plano: se sigue con las lecturas al abrir
  }
}

function drainBackgroundReadings(): { at: number; count: number; bootMs: number }[] {
  try {
    if (typeof StepCounter?.drainReadings !== 'function') return [];
    return StepCounter.drainReadings().filter((r) => Number.isFinite(r.at) && Number.isFinite(r.count) && r.count >= 0);
  } catch {
    return [];
  }
}

// Pasos del día que Google Play services anotó aunque Camina estuviera cerrada (la primera llamada deja la
// suscripción hecha). null si el teléfono o esta versión de la app no pueden: se sigue solo con el contador.
async function readRecordedSteps(day: Date): Promise<number | null> {
  if (typeof StepCounter?.recordedStepsAsync !== 'function') return null;
  const start = boliviaStartOfDay(day).getTime();
  const end = Math.min(start + 86_400_000, Date.now());
  const n = await withTimeout(StepCounter.recordedStepsAsync(start, end), READ_TIMEOUT_MS, null).catch(() => null);
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : null;
}

// Las lecturas van de a una: si dos se cruzaran, las dos partirían del mismo dato guardado y se perderían pasos.
let queue: Promise<unknown> = Promise.resolve();

// Lee el contador, anota la lectura y devuelve los pasos del día pedido. null si el contador no se puede usar.
export function readSensorDaySteps(day: Date): Promise<number | null> {
  const run = async (): Promise<number | null> => {
    if ((await sensorStatus()) !== 'active') return null;
    scheduleBackgroundReadings();
    const recorded = await readRecordedSteps(day);
    const reading = await StepCounter!.readAsync(READ_TIMEOUT_MS).catch(() => null);
    let state: SensorState = EMPTY_SENSOR_STATE;
    try {
      const raw = await AsyncStorage.getItem(KEY);
      if (raw) state = { ...EMPTY_SENSOR_STATE, ...(JSON.parse(raw) as SensorState) };
    } catch {
      // dato guardado roto: se empieza de nuevo
    }
    // Lecturas anotadas con la app cerrada (si el teléfono las entrega): se aplican en orden con su propia hora,
    // con los mismos topes de siempre. Así el día se reparte con la medianoche real y no a ojo.
    let changed = false;
    for (const r of drainBackgroundReadings()) {
      if (state.at != null && r.at <= state.at) continue;
      state = applyReading(state, { count: r.count, bootMs: r.bootMs }, r.at, FNS);
      changed = true;
    }
    if (reading) {
      state = applyReading(state, reading, Date.now(), FNS);
      changed = true;
    }
    // Las lecturas ya se borraron del teléfono: se guardan siempre, aunque la lectura de ahora haya fallado.
    if (changed) await AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
    // Las dos cuentas salen del mismo teléfono: se usa la mayor, nunca se suman.
    return Math.max(state.days[boliviaDay(day)] ?? 0, recorded ?? 0);
  };
  const p = queue.then(run, run);
  queue = p.catch(() => null);
  return p.catch(() => null);
}
