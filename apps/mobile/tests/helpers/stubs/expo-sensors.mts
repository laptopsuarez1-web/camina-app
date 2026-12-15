// expo-sensors mínimo: solo los permisos del podómetro (actividad física), controlables desde la prueba.
// rn* controla la petición por PermissionsAndroid (stub de react-native), que comparte este mismo estado.
export const sensorPerm = {
  granted: false,
  grantOnRequest: true,
  requests: 0,
  failRequest: false,
  neverAskAgain: false,
  rnRequests: 0,
  rnHang: false,
  rnThrows: false,
};
export function resetSensorPerm() {
  Object.assign(sensorPerm, { granted: false, grantOnRequest: true, requests: 0, failRequest: false, neverAskAgain: false, rnRequests: 0, rnHang: false, rnThrows: false });
}
export const Pedometer = {
  async getPermissionsAsync() {
    return { granted: sensorPerm.granted, status: sensorPerm.granted ? 'granted' : 'undetermined', canAskAgain: !sensorPerm.neverAskAgain };
  },
  async requestPermissionsAsync() {
    sensorPerm.requests += 1;
    if (sensorPerm.failRequest) throw new Error('sin actividad');
    if (sensorPerm.grantOnRequest && !sensorPerm.neverAskAgain) sensorPerm.granted = true;
    return { granted: sensorPerm.granted, status: sensorPerm.granted ? 'granted' : 'denied', canAskAgain: !sensorPerm.neverAskAgain };
  },
  async isAvailableAsync() {
    return true;
  },
};
