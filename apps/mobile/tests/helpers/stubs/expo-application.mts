// expo-application mínimo para probar en Node.
export const nativeApplicationVersion = '1.0.0';
export const nativeBuildVersion = '1';
export const applicationId = 'bo.camina.app';
// Las pruebas pueden cambiar el identificador del sistema para simular borrar la app y reinstalarla.
export async function getIosIdForVendorAsync() { return (globalThis as { __vendorId?: string }).__vendorId ?? 'test-vendor-id'; }
export function getAndroidId() { return 'test-android-id'; }
