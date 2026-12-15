// lib/android-steps-probe.ts (código REAL con dobles): el botón «Tus pasos» y los botones del aviso de Inicio en Android.
// Lo que se prueba: el orden (contador primero), que nunca manda a instalar Google Fit ni algo que ya está, y que
// nada se queda trabado si Health Connect o el permiso del teléfono no contestan.
import test, { beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { Platform, opened } from 'react-native';
import { resetStorage } from './helpers/stubs/async-storage.mts';
import { sensorPerm, resetSensorPerm } from './helpers/stubs/expo-sensors.mts';
import { counter, resetCounter } from './helpers/stubs/step-counter.mts';
import { hc, resetHc } from './helpers/stubs/health-connect.mts';
import { activateAndroidSteps, androidStepsState, probeAndroidSetup, runStepsAction } from '../src/lib/android-steps-probe.ts';
import { requestSensorPermission, sensorStatus } from '../src/lib/sensor-steps.ts';
import { withTimeout, TIMED_OUT } from '../src/lib/with-timeout.ts';

beforeEach(() => {
  resetStorage();
  resetSensorPerm();
  resetCounter();
  resetHc();
  opened.length = 0;
  (Platform as { OS: string; Version: number }).OS = 'android';
  (Platform as { OS: string; Version: number }).Version = 34;
});

const noFit = () => assert.ok(!opened.some((u) => /apps\.fitness/.test(u)), `abrió Google Fit: ${opened.join(', ')}`);

test('caso de Marcos: Health Connect con permiso pero vacío → un toque activa el contador y queda listo', async () => {
  hc.granted = true;
  hc.hasRecords = false;
  assert.equal((await androidStepsState()).step, 'counter');
  const after = await activateAndroidSteps();
  assert.equal(after.counter, 'active');
  assert.equal(after.step, 'done');
  assert.equal(sensorPerm.rnRequests, 1);
  assert.equal(hc.requests, 0); // ya tenía Health Connect: no se vuelve a abrir su ventana
  assert.deepEqual(opened, []); // no se abrió ninguna tienda
});

test('persona nueva: contador y después el permiso de Health Connect, sin tiendas', async () => {
  const after = await activateAndroidSteps();
  assert.equal(after.counter, 'active');
  assert.equal(hc.requests, 1);
  assert.equal(hc.granted, true);
  assert.deepEqual(opened, []);
});

test('si niega el contador no se sigue con Health Connect ni se abre nada', async () => {
  sensorPerm.grantOnRequest = false;
  const after = await activateAndroidSteps();
  assert.equal(after.counter, 'needs-permission');
  assert.equal(hc.requests, 0);
  assert.deepEqual(opened, []);
});

test('«no volver a preguntar»: queda bloqueado y el botón lleva a Ajustes', async () => {
  sensorPerm.neverAskAgain = true;
  assert.equal(await requestSensorPermission(), 'blocked');
  assert.equal(await sensorStatus(), 'blocked');
  assert.equal((await androidStepsState()).step, 'app-settings');
  await activateAndroidSteps();
  assert.ok(opened.includes('settings:app'));
  // Lo activa en Ajustes y vuelve: cuenta.
  sensorPerm.granted = true;
  assert.equal(await sensorStatus(), 'active');
  assert.equal(await requestSensorPermission(), 'granted');
});

test('Android 9 (sin permiso de actividad física): el contador cuenta sin pedir nada', async () => {
  (Platform as { Version: number }).Version = 28;
  assert.equal(await sensorStatus(), 'active');
  assert.equal(await requestSensorPermission(), 'granted');
  assert.equal(sensorPerm.rnRequests + sensorPerm.requests, 0);
});

test('si la ventana de React Native falla, se usa la de Expo', async () => {
  sensorPerm.rnThrows = true;
  assert.equal(await requestSensorPermission(), 'granted');
  assert.equal(sensorPerm.requests, 1);
});

test('Health Connect instalado pero viejo: «needs-update» y abre la actualización oficial', async () => {
  hc.sdk = 2;
  assert.equal(await probeAndroidSetup(), 'needs-update');
  counter.available = false; // sin contador, el paso es actualizar
  assert.equal((await androidStepsState()).step, 'hc-update');
  await runStepsAction('hc-update');
  assert.equal(opened.length, 1);
  assert.match(opened[0], /id=com\.google\.android\.apps\.healthdata&url=healthconnect/);
  noFit();
});

test('Android 14+ sin contador y sin Health Connect: abre Health Connect, no la tienda', async () => {
  hc.sdk = 1;
  counter.available = false;
  assert.equal((await androidStepsState()).step, 'hc-settings');
  await activateAndroidSteps();
  assert.equal(hc.settingsOpened, 1);
  assert.deepEqual(opened, []);
});

test('Android 12 sin contador y sin Health Connect: tienda de Health Connect (no Google Fit)', async () => {
  (Platform as { Version: number }).Version = 31;
  hc.sdk = 1;
  counter.available = false;
  await activateAndroidSteps();
  assert.equal(opened.length, 1);
  assert.match(opened[0], /healthdata/);
  noFit();
});

test('permiso de Health Connect que nunca contesta: no se queda trabado', async () => {
  counter.available = false;
  hc.requestHangs = true;
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const p = runStepsAction('hc-permission');
    // Deja correr las promesas y adelanta el reloj más allá del tope de la ventana.
    for (let i = 0; i < 20; i++) {
      await Promise.resolve();
      mock.timers.tick(5_000);
    }
    assert.equal(await p, 'opened'); // sin respuesta: abre los ajustes de Health Connect
    assert.equal(hc.settingsOpened, 1);
  } finally {
    mock.timers.reset();
  }
});

test('aviso de actividad física que nunca contesta: se vuelve a mirar el permiso y sigue', async () => {
  sensorPerm.rnHang = true;
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const p = requestSensorPermission();
    for (let i = 0; i < 20; i++) {
      await Promise.resolve();
      mock.timers.tick(5_000);
    }
    assert.equal(await p, 'denied');
  } finally {
    mock.timers.reset();
  }
});

test('Health Connect que no responde al revisar: error, no espera infinita', async () => {
  hc.sdkHangs = true;
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const p = probeAndroidSetup();
    for (let i = 0; i < 10; i++) {
      await Promise.resolve();
      mock.timers.tick(3_000);
    }
    assert.equal(await p, 'error');
  } finally {
    mock.timers.reset();
  }
});

test('withTimeout: devuelve el resultado o el reemplazo, nunca espera de más', async () => {
  assert.equal(await withTimeout(Promise.resolve(5), 10), 5);
  assert.equal(await withTimeout(new Promise(() => {}), 5), TIMED_OUT);
  assert.equal(await withTimeout(new Promise(() => {}), 5, null), null);
  await assert.rejects(withTimeout(Promise.reject(new Error('x')), 10));
});
