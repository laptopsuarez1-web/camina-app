// react-native mínimo para probar en Node (el paquete real trae sintaxis Flow que Node no entiende).
import { sensorPerm } from './expo-sensors.mts';

export const Platform = {
  OS: 'ios' as 'ios' | 'android' | 'web',
  Version: 34 as number | string,
  select: <T,>(o: { ios?: T; android?: T; default?: T }) => o.ios ?? o.default,
};
export const AppState = { currentState: 'active', addEventListener: () => ({ remove() {} }) };

// Permisos de Android de React Native. Usa el mismo estado que el podómetro de expo-sensors (el permiso es uno solo:
// actividad física), así una prueba lo controla desde un solo lugar.
export const PermissionsAndroid = {
  async check(_permission: string) {
    return sensorPerm.granted;
  },
  async request(_permission: string): Promise<'granted' | 'denied' | 'never_ask_again'> {
    sensorPerm.rnRequests += 1;
    if (sensorPerm.rnHang) return new Promise(() => {});
    if (sensorPerm.rnThrows) throw new Error('Tried to use permissions API while not attached to an Activity.');
    if (sensorPerm.neverAskAgain) return 'never_ask_again';
    if (sensorPerm.grantOnRequest) sensorPerm.granted = true;
    return sensorPerm.granted ? 'granted' : 'denied';
  },
};
// Lo que la app intenta abrir (tiendas, ajustes), para verificar que nunca manda a instalar algo que no hace falta.
export const opened: string[] = [];
export const Linking = {
  async openURL(url: string) {
    opened.push(url);
  },
  async openSettings() {
    opened.push('settings:app');
  },
  async sendIntent(action: string) {
    opened.push(`intent:${action}`);
  },
};
export const Dimensions = { get: () => ({ width: 360, height: 800 }) };
export const PixelRatio = { get: () => 3 };
export default { Platform, AppState, PermissionsAndroid, Linking, Dimensions, PixelRatio };
