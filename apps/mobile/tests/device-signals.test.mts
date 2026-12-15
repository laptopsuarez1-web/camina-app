import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { db, resetDb } from './helpers/stubs/supabase.mts';

beforeEach(() => resetDb());

// Cada prueba usa un usuario distinto: registerDevice recuerda al último usuario ya registrado.
test('manda el id del celular y las señales a register_device_v2', async () => {
  const { registerDevice } = await import('../src/lib/device.ts');
  db.rpc.register_device_v2 = () => 'ok';
  assert.equal(await registerDevice('u-a'), 'ok');
  const call = db.rpcLog.find((r) => r.name === 'register_device_v2');
  assert.ok(call);
  assert.equal(typeof call.args.p_device_id, 'string');
  assert.equal(call.args.p_signals.platform, 'ios');
});

test('si el servidor aún no tiene la versión nueva, usa register_device', async () => {
  const { registerDevice } = await import('../src/lib/device.ts');
  db.rpc.register_device = () => 'blocked';
  assert.equal(await registerDevice('u-b'), 'blocked');
  assert.deepEqual(db.rpcLog.map((r) => r.name), ['register_device_v2', 'register_device']);
});
