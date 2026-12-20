// lib/analytics.ts (código REAL con dobles): medición de pantallas y toques a locales.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setAuth } from './helpers/stubs/auth-store.mts';
import { db, resetDb } from './helpers/stubs/supabase.mts';
import {
  screenName, trackScreen, trackBusinessOpen, trackMapPin, flushEvents, __resetAnalytics, __queued, FLUSH_AT, MAX_QUEUED,
} from '../src/lib/analytics.ts';

const BIZ = '11111111-2222-3333-4444-555555555555';

beforeEach(() => {
  __resetAnalytics();
  resetDb();
  setAuth('u-1');
  db.rpc.log_app_events = () => ({ data: 1 });
});

test('nombre de pantalla: sin grupos ni ids', () => {
  assert.equal(screenName(['(tabs)', 'ranking']), 'ranking');
  assert.equal(screenName(['(tabs)', 'grupos', '[groupId]']), 'grupos/detalle');
  assert.equal(screenName(['(tabs)']), 'inicio');
  assert.equal(screenName([]), 'inicio');
});

test('la misma pantalla seguida se cuenta una vez; con force se cuenta de nuevo', () => {
  trackScreen('ranking');
  trackScreen('ranking');
  trackScreen('ranking', true);
  trackScreen('ruta-mes');
  assert.deepEqual(__queued().map((e) => (e as { s: string }).s), ['ranking', 'ranking', 'ruta-mes']);
});

test('sin sesión no se junta nada', () => {
  setAuth(null);
  trackScreen('ranking');
  trackBusinessOpen(BIZ, 'lista');
  assert.equal(__queued().length, 0);
});

test('envía el lote con versión y sistema, y no manda ubicación', async () => {
  trackScreen('canjes');
  trackBusinessOpen(BIZ, 'mapa');
  trackMapPin(BIZ);
  await flushEvents();
  assert.equal(db.rpcLog.length, 1);
  const { name, args } = db.rpcLog[0];
  assert.equal(name, 'log_app_events');
  assert.equal(args.p_app_version, '1.0.0');
  assert.equal(args.p_events.length, 3);
  assert.deepEqual(args.p_events.map((e: { e: string }) => e.e), ['screen_view', 'business_open', 'map_pin_tap']);
  assert.equal(args.p_events[1].src, 'mapa');
  for (const e of args.p_events) {
    assert.deepEqual(Object.keys(e).filter((k) => !['e', 's', 'b', 'src', 't'].includes(k)), []);
  }
  assert.equal(__queued().length, 0);
});

test(`al llegar a ${FLUSH_AT} eventos envía sin esperar`, async () => {
  for (let i = 0; i < FLUSH_AT; i++) trackBusinessOpen(BIZ, 'lista');
  await new Promise((r) => setImmediate(r));
  assert.equal(db.rpcLog.length, 1);
  assert.equal(db.rpcLog[0].args.p_events.length, FLUSH_AT);
});

test('un error de la red no rompe nada y descarta el lote', async () => {
  db.rpc.log_app_events = () => { throw new Error('sin red'); };
  trackScreen('perfil');
  await flushEvents();
  assert.equal(__queued().length, 0);
});

test(`sin poder enviar guarda como mucho ${MAX_QUEUED}, los más nuevos`, () => {
  // Envío ocupado: se simula con muchos eventos sin esperar al envío.
  db.rpc.log_app_events = () => new Promise(() => {});
  for (let i = 0; i < MAX_QUEUED + 30; i++) trackScreen(`p${i}`);
  assert.ok(__queued().length <= MAX_QUEUED);
  const last = __queued().at(-1) as { s: string };
  assert.equal(last.s, `p${MAX_QUEUED + 29}`);
});
