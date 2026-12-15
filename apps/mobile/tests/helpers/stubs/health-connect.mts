// react-native-health-connect simulado: instalado / para actualizar / no está, permiso de Pasos y una ventana de
// permisos que puede no contestar nunca (lo que trababa la app).
export const SdkAvailabilityStatus = { SDK_UNAVAILABLE: 1, SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED: 2, SDK_AVAILABLE: 3 } as const;

export const hc = {
  sdk: 3 as number,
  granted: false,
  grantOnRequest: true,
  hasRecords: false,
  requestHangs: false,
  sdkHangs: false,
  requests: 0,
  settingsOpened: 0,
};
export function resetHc() {
  Object.assign(hc, { sdk: 3, granted: false, grantOnRequest: true, hasRecords: false, requestHangs: false, sdkHangs: false, requests: 0, settingsOpened: 0 });
}

export async function getSdkStatus() {
  if (hc.sdkHangs) return new Promise<number>(() => {});
  return hc.sdk;
}
export async function initialize() {
  return hc.sdk === 3;
}
export async function getGrantedPermissions() {
  return hc.granted ? [{ recordType: 'Steps', accessType: 'read' }] : [];
}
export async function requestPermission(_p: unknown) {
  hc.requests += 1;
  if (hc.requestHangs) return new Promise<never>(() => {});
  if (hc.grantOnRequest) hc.granted = true;
  return hc.granted ? [{ recordType: 'Steps', accessType: 'read' }] : [];
}
export async function readRecords(_t: string, _o: unknown) {
  return { records: hc.hasRecords ? [{ count: 10 }] : [], pageToken: undefined };
}
export function openHealthConnectSettings() {
  hc.settingsOpened += 1;
}
