import { Dimensions, PixelRatio, Platform } from 'react-native';
import * as Application from 'expo-application';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Paths } from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';

// Un celular, una cuenta. Los pasos salen del teléfono (Salud / Health Connect), así que si dos cuentas entran desde el
// mismo celular las dos verían los mismos pasos. El servidor deja el celular a la primera cuenta que lo usó y a las
// demás no les suma pasos ni Puntos desde ahí. No se guarda nada personal: es un código propio de la instalación.
export type DeviceStatus = 'ok' | 'blocked' | 'unknown';

const FALLBACK_KEY = 'camina_install_id';
const KEYCHAIN_KEY = 'camina_device_id';

// iPhone: el identificador del sistema cambia si se borran TODAS las apps del mismo desarrollador y se reinstala.
// Se guarda la primera vez en el llavero (que sobrevive a reinstalar) y ese es el código del celular; el identificador
// actual se manda aparte para que el servidor lo anote como del mismo dueño.
async function iosStableId(current: string): Promise<string> {
  // El llavero se lee con el mismo permiso con que se guardó (después del primer desbloqueo): así también responde si la
  // app despierta en segundo plano con el teléfono bloqueado. Si la lectura FALLA (no es lo mismo que "vacío") se reintenta
  // una vez y, si sigue fallando, se lanza el error: es mejor no registrar el celular ahora que anotarlo con otro código.
  const options = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK };
  let saved: string | null = null;
  for (let attempt = 0; ; attempt++) {
    try {
      saved = await SecureStore.getItemAsync(KEYCHAIN_KEY, options);
      break;
    } catch (e) {
      if (attempt >= 1) throw e;
      await new Promise((r) => setTimeout(r, 300));
    }
  }
  if (saved && saved.length >= 6) return saved;
  try {
    await SecureStore.setItemAsync(KEYCHAIN_KEY, current, options);
  } catch {
    // sin llavero para escribir: se usa el del sistema
  }
  return current;
}

async function deviceId(): Promise<{ id: string; currentId: string | null } | null> {
  let id: string | null = null;
  if (Platform.OS === 'android') id = Application.getAndroidId();
  else if (Platform.OS === 'ios') id = await Application.getIosIdForVendorAsync();
  if (id && Platform.OS === 'ios') {
    const stable = await iosStableId(id);
    return { id: stable, currentId: stable === id ? null : id };
  }
  if (id) return { id, currentId: null };
  // Sin identificador del sistema: uno propio de esta instalación.
  let own = await AsyncStorage.getItem(FALLBACK_KEY);
  if (!own) {
    own = `inst-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    await AsyncStorage.setItem(FALLBACK_KEY, own);
  }
  return { id: own, currentId: null };
}

// ---- Señales para detectar la app "en dos" (Dual Messenger, segundo espacio, clonadores) ----
// En una copia clonada Android da otro ANDROID_ID, pero el aparato es el mismo: modelo, huella del sistema y pantalla
// salen iguales en las dos copias. Además, en un espacio secundario la carpeta de datos de la app cuelga de otro
// usuario (/data/user/95/...) o de la app clonadora. Solo se manda esto (nada personal) y solo sirve para avisar al equipo.
type AppSpace = { appUser: number | null; clone: 'user' | 'container' | null };

function appSpace(): AppSpace {
  if (Platform.OS !== 'android') return { appUser: null, clone: null };
  try {
    const path = decodeURIComponent(Paths.document.uri).replace(/^file:\/\//, '');
    const m = path.match(/^\/data\/(?:user|user_de)\/(\d+)\/([^/]+)\//);
    const legacy = path.match(/^\/data\/data\/([^/]+)\//);
    const appUser = m ? Number(m[1]) : legacy ? 0 : null;
    const pkg = m ? m[2] : legacy ? legacy[1] : null;
    const expected = Application.applicationId;
    if (appUser == null || !pkg) return { appUser, clone: path.includes('/data/') ? 'container' : null };
    if (expected && pkg !== expected) return { appUser, clone: 'container' };
    return { appUser, clone: appUser !== 0 ? 'user' : null };
  } catch {
    return { appUser: null, clone: null };
  }
}

async function deviceSignals(currentId: string | null): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = { platform: Platform.OS };
  if (currentId) out.current_id = currentId;
  if (Platform.OS !== 'android') return out;
  try {
    const c = (Platform.constants ?? {}) as unknown as Record<string, unknown>;
    const screen = Dimensions.get('screen');
    const tz = (() => {
      try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; }
    })();
    const raw = [c.Brand, c.Manufacturer, c.Model, c.Fingerprint, c.Release, c.Version, Math.round(screen.width * PixelRatio.get()), Math.round(screen.height * PixelRatio.get()), tz].join('|');
    const hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, raw);
    const space = appSpace();
    out.hw = hash.slice(0, 40);
    out.model = [c.Brand, c.Model].filter(Boolean).join(' ').slice(0, 80);
    out.app_user = space.appUser;
    out.clone_hint = space.clone;
  } catch {
    // sin señales: el celular se registra igual
  }
  return out;
}

let current: { userId: string; promise: Promise<DeviceStatus> } | null = null;

// Registra el celular para esta cuenta (una sola vez por inicio de sesión). Si no hay conexión devuelve 'unknown'
// y se reintenta la próxima vez.
export function registerDevice(userId: string): Promise<DeviceStatus> {
  if (current?.userId === userId) return current.promise;
  // El catch de adentro se compara con esta entrada (no con la promesa, que todavía no existe cuando se escribe esa línea).
  const entry = { userId, promise: undefined as unknown as Promise<DeviceStatus> };
  entry.promise = (async (): Promise<DeviceStatus> => {
    try {
      const dev = await deviceId();
      if (!dev) return 'unknown';
      const signals = await deviceSignals(dev.currentId);
      let { data, error } = await supabase.rpc('register_device_v2', { p_device_id: dev.id, p_signals: signals });
      // Servidor sin la versión nueva todavía: se usa la de siempre.
      if (error) ({ data, error } = await supabase.rpc('register_device', { p_device_id: dev.id }));
      if (error) throw error;
      return data === 'blocked' ? 'blocked' : 'ok';
    } catch {
      if (current === entry) current = null;
      return 'unknown';
    }
  })();
  current = entry;
  return entry.promise;
}
