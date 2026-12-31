// lib/android-steps-setup.ts: qué se le pide a la persona en Android según lo que ya tiene el teléfono.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  androidStepsNotice,
  nextActivationStep,
  resolveAndroidSetup,
  stepsReady,
  healthConnectStoreUrl,
  type NoticeInput,
  type AndroidStepsSetup,
  type CounterState,
  type HcState,
} from '../src/lib/android-steps-setup.ts';

const ok = { sdk: 'available', granted: true, hasRecentSteps: true } as const;

test('sin lectura todavía: revisando', () => {
  assert.equal(resolveAndroidSetup(null), 'checking');
});

test('Health Connect que falta y Health Connect para actualizar son cosas distintas', () => {
  assert.equal(resolveAndroidSetup({ ...ok, sdk: 'unavailable' }), 'needs-system');
  // Antes las dos decían «Instala Health Connect» aunque la persona ya lo tuviera instalado.
  assert.equal(resolveAndroidSetup({ ...ok, sdk: 'update-required' }), 'needs-update');
});

test('permiso denegado o revocado: pide el permiso, aunque haya pasos viejos', () => {
  assert.equal(resolveAndroidSetup({ ...ok, granted: false }), 'needs-permission');
});

test('permiso dado pero sin pasos guardados', () => {
  assert.equal(resolveAndroidSetup({ ...ok, hasRecentSteps: false }), 'needs-source');
});

test('todo listo: activado', () => {
  assert.equal(resolveAndroidSetup(ok), 'active');
});

test('error técnico: recuperable, distinto de permiso negado', () => {
  assert.equal(resolveAndroidSetup({ ...ok, granted: false, failed: true }), 'error');
});

test('el enlace de la tienda es el oficial de Health Connect, nunca Google Fit', () => {
  const { market, web } = healthConnectStoreUrl();
  assert.match(market, /^market:\/\/details\?id=com\.google\.android\.apps\.healthdata/);
  assert.match(web, /^https:\/\/play\.google\.com\/store\/apps\/details\?id=com\.google\.android\.apps\.healthdata/);
});

// ---------- Botón «Tus pasos» ----------
const SETUPS: AndroidStepsSetup[] = ['checking', 'needs-system', 'needs-update', 'needs-permission', 'needs-source', 'active', 'error'];
const COUNTERS: CounterState[] = ['checking', 'unavailable', 'needs-permission', 'blocked', 'active'];

test('con el contador del teléfono activo ya está listo, tenga lo que tenga Health Connect', () => {
  for (const s of SETUPS) {
    assert.equal(stepsReady(s, 'active'), true);
    assert.equal(nextActivationStep(s, 'active', 30), 'done');
  }
});

test('Health Connect con pasos guardados: listo sin pedir nada más', () => {
  for (const c of COUNTERS) assert.equal(nextActivationStep('active', c, 34), 'done');
});

test('lo primero que se pide es el contador (un «Permitir», nada que instalar)', () => {
  for (const s of SETUPS.filter((x) => x !== 'active')) {
    assert.equal(nextActivationStep(s, 'needs-permission', 30), 'counter');
    assert.equal(nextActivationStep(s, 'needs-permission', 36), 'counter');
  }
});

test('permiso del contador bloqueado: va directo a Ajustes', () => {
  assert.equal(nextActivationStep('needs-source', 'blocked', 34), 'app-settings');
});

test('sin contador: cada estado de Health Connect tiene su camino', () => {
  assert.equal(nextActivationStep('needs-permission', 'unavailable', 34), 'hc-permission');
  assert.equal(nextActivationStep('needs-update', 'unavailable', 31), 'hc-update');
  assert.equal(nextActivationStep('needs-system', 'unavailable', 31), 'hc-install');
  // En Android 14+ Health Connect viene con el sistema: nunca se manda a la Play Store a instalarlo.
  assert.equal(nextActivationStep('needs-system', 'unavailable', 34), 'hc-settings');
  assert.equal(nextActivationStep('needs-source', 'unavailable', 34), 'hc-settings');
  assert.equal(nextActivationStep('needs-source', 'unavailable', 30), 'hc-settings');
});

// ---------- Aviso de Inicio ----------
const base: NoticeInput = { api: 34, hc: 'ok', counter: 'needs-permission', steps: 0, hour: 12 };
const HCS: HcState[] = ['checking', 'not-installed', 'needs-update', 'denied', 'error', 'ok'];

function allNotices() {
  const out = [];
  for (const api of [28, 31, 33, 34, 36]) for (const hc of HCS) for (const counter of COUNTERS) for (const hour of [7, 12])
    for (const hcErrorKind of ['service', 'permission', null] as const) out.push(androidStepsNotice({ api, hc, counter, steps: 0, hour, hcErrorKind }));
  return out;
}

test('ningún aviso menciona ni manda a instalar Google Fit', () => {
  for (const n of allNotices()) {
    if (!n) continue;
    const text = `${n.title} ${n.body} ${n.primary?.label ?? ''} ${(n.secondary ?? []).map((s) => s.label).join(' ')}`;
    assert.doesNotMatch(text, /google fit/i);
  }
});

test('todo aviso con botón tiene una acción conocida (ningún botón muerto)', () => {
  const known = new Set(['counter', 'app-settings', 'hc-permission', 'hc-install', 'hc-update', 'hc-settings', 'retry', 'battery-settings']);
  for (const n of allNotices()) {
    if (!n?.primary) continue;
    assert.ok(known.has(n.primary.action), n.primary.action);
    for (const s of n.secondary ?? []) assert.ok(known.has(s.action), s.action);
  }
});

test('con pasos de hoy no se muestra nada', () => {
  for (const hc of HCS)
    for (const counter of COUNTERS) {
      if (counter === 'active' && hc === 'denied') continue;
      assert.equal(androidStepsNotice({ ...base, api: 35, hc, counter, steps: 120 }), null);
    }
});

test('Android 14+ con contador y sin permiso de Health Connect: se ofrece aunque haya pasos', () => {
  for (const steps of [0, 120]) {
    const n = androidStepsNotice({ ...base, api: 35, counter: 'active', hc: 'denied', steps })!;
    assert.equal(n.kind, 'hc-background');
    assert.equal(n.primary?.action, 'hc-permission');
  }
  // En Android 13 o menos Health Connect no cuenta solo: no se ofrece.
  assert.equal(androidStepsNotice({ ...base, api: 33, counter: 'active', hc: 'denied', steps: 120 }), null);
});

test('mientras se revisa no se adivina: sin aviso', () => {
  assert.equal(androidStepsNotice({ ...base, counter: 'checking', hc: 'checking' }), null);
  assert.equal(androidStepsNotice({ ...base, counter: 'checking', hc: 'denied' }), null);
  assert.equal(androidStepsNotice({ ...base, counter: 'unavailable', hc: 'checking' }), null);
});

test('Health Connect vacío y contador sin permiso: «Contar con mi teléfono» (el caso de Marcos)', () => {
  const n = androidStepsNotice({ ...base, hc: 'ok', counter: 'needs-permission' })!;
  assert.equal(n.kind, 'counter');
  assert.equal(n.primary?.label, 'Contar con mi teléfono');
  assert.equal(n.primary?.action, 'counter');
  assert.equal(n.secondary, undefined); // un solo botón, sin «Usar Google Fit» al lado
});

test('también se ofrece el contador si Health Connect no está, pide actualizar o falló', () => {
  for (const hc of ['not-installed', 'needs-update', 'denied', 'error'] as const)
    assert.equal(androidStepsNotice({ ...base, hc, counter: 'needs-permission' })?.kind, 'counter');
});

test('contador bloqueado: el botón abre Ajustes', () => {
  const n = androidStepsNotice({ ...base, counter: 'blocked' })!;
  assert.equal(n.primary?.action, 'app-settings');
});

test('contador recién activado y 0 pasos: «Listo», sin botones', () => {
  const n = androidStepsNotice({ ...base, api: 33, counter: 'active', hc: 'denied' })!;
  assert.equal(n.kind, 'counter-ready');
  assert.equal(n.primary, undefined);
});

test('a la mañana temprano con Health Connect bien: no molesta', () => {
  assert.equal(androidStepsNotice({ ...base, counter: 'active', hour: 7 }), null);
  assert.equal(androidStepsNotice({ ...base, counter: 'unavailable', hour: 7 }), null);
});

test('sin contador: instalar solo en Android 13 o menos; en 14+ abrir Health Connect', () => {
  assert.equal(androidStepsNotice({ ...base, api: 31, counter: 'unavailable', hc: 'not-installed' })?.primary?.action, 'hc-install');
  assert.equal(androidStepsNotice({ ...base, api: 34, counter: 'unavailable', hc: 'not-installed' })?.primary?.action, 'hc-settings');
});

test('sin contador y Health Connect viejo: «Actualizar», no «Instalar»', () => {
  const n = androidStepsNotice({ ...base, api: 31, counter: 'unavailable', hc: 'needs-update' })!;
  assert.equal(n.primary?.action, 'hc-update');
  assert.doesNotMatch(n.title, /instala/i);
});

test('sin contador y Health Connect vacío en Android 14+: activar Pasos en Health Connect', () => {
  const n = androidStepsNotice({ ...base, api: 36, counter: 'unavailable', hc: 'ok' })!;
  assert.equal(n.kind, 'hc-empty');
  assert.equal(n.primary?.action, 'hc-settings');
  assert.match(n.body, /Dispositivos/);
});

test('error de Health Connect por batería: Reintentar + ajustes de batería', () => {
  const n = androidStepsNotice({ ...base, counter: 'unavailable', hc: 'error', hcErrorKind: 'service', hcErrorDetail: 'lectura: Binding died' })!;
  assert.equal(n.primary?.action, 'retry');
  assert.deepEqual(n.secondary?.map((s) => s.action), ['battery-settings', 'hc-settings']);
  assert.equal(n.detail, 'lectura: Binding died');
});
