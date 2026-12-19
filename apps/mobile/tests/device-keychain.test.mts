import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { db, resetDb } from './helpers/stubs/supabase.mts';

const g = globalThis as { __vendorId?: string; __keychainBroken?: boolean };
beforeEach(() => {
  resetDb();
  g.__vendorId = undefined;
  g.__keychainBroken = false;
});

test('iPhone: al reinstalar (cambia el identificador del sistema) el código del celular es el mismo', async () => {
  const { registerDevice } = await import('../src/lib/device.ts');
  db.rpc.register_device_v2 = () => 'ok';
  g.__vendorId = 'vendor-antes';
  assert.equal(await registerDevice('k-1'), 'ok');
  g.__vendorId = 'vendor-despues';
  assert.equal(await registerDevice('k-2'), 'ok');
  const calls = db.rpcLog.filter((r) => r.name === 'register_device_v2');
  assert.equal(calls.length, 2);
  assert.equal(calls[1].args.p_device_id, calls[0].args.p_device_id);
  assert.equal(calls[1].args.p_signals.current_id, 'vendor-despues');
});

test('iPhone: si el llavero no responde no se registra con otro código (queda para reintentar)', async () => {
  const { registerDevice } = await import('../src/lib/device.ts');
  db.rpc.register_device_v2 = () => 'ok';
  g.__keychainBroken = true;
  assert.equal(await registerDevice('k-3'), 'unknown');
  assert.equal(db.rpcLog.filter((r) => r.name === 'register_device_v2').length, 0);
  g.__keychainBroken = false;
  assert.equal(await registerDevice('k-3'), 'ok');
});
