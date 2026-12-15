// react-native mínimo para probar en Node (el paquete real trae sintaxis Flow que Node no entiende).
export const Platform = { OS: 'ios' as 'ios' | 'android' | 'web', select: <T,>(o: { ios?: T; android?: T; default?: T }) => o.ios ?? o.default };
export const AppState = { currentState: 'active', addEventListener: () => ({ remove() {} }) };
export const Dimensions = { get: () => ({ width: 360, height: 800 }) };
export const PixelRatio = { get: () => 3 };
export default { Platform, AppState, Dimensions, PixelRatio };
