import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oneAtATime } from '../src/lib/permission-queue.ts';

// Dos permisos pedidos a la vez: el segundo espera a que termine el primero (en Android, si no, se pierde uno).
test('los permisos se piden de a uno, en orden', async () => {
  const log: string[] = [];
  const ask = (name: string, ms: number) => () =>
    new Promise<string>((resolve) => {
      log.push(`abre ${name}`);
      setTimeout(() => { log.push(`cierra ${name}`); resolve(name); }, ms);
    });
  const [a, b] = await Promise.all([oneAtATime(ask('pasos', 30)), oneAtATime(ask('avisos', 5))]);
  assert.equal(a, 'pasos');
  assert.equal(b, 'avisos');
  assert.deepEqual(log, ['abre pasos', 'cierra pasos', 'abre avisos', 'cierra avisos']);
});

test('si uno falla, el siguiente se pide igual', async () => {
  const fail = oneAtATime(() => Promise.reject(new Error('Another permissions request is in progress')));
  const next = oneAtATime(async () => 'avisos');
  await assert.rejects(fail);
  assert.equal(await next, 'avisos');
});
