import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLogoQueue } from '../src/lib/map-logos.ts';

const tick = () => new Promise((r) => setTimeout(r, 0));

function fakeNet() {
  const open = new Map<string, { ok: () => void; fail: () => void }>();
  const asked: string[] = [];
  const load = (url: string) => {
    asked.push(url);
    return new Promise<void>((ok, fail) => { open.set(url, { ok, fail: () => fail(new Error('sin señal')) }); });
  };
  return { open, asked, load };
}

// Con mala señal los logos se quedan colgados: nunca pueden ocupar los 4 lugares que tiene iPhone para cargar imágenes.
test('logos del mapa: nunca más de 2 a la vez aunque se pidan 60', async () => {
  const net = fakeNet();
  const q = createLogoQueue(net.load);
  for (let i = 0; i < 60; i++) q.want(`logo${i}`);
  await tick();
  assert.deepEqual(net.asked, ['logo0', 'logo1']);
  net.open.get('logo0')!.ok();
  await tick();
  assert.deepEqual(net.asked, ['logo0', 'logo1', 'logo2']);
});

test('logos del mapa: el pin que está en pantalla pasa adelante de la precarga', async () => {
  const net = fakeNet();
  const q = createLogoQueue(net.load);
  for (let i = 0; i < 10; i++) q.want(`logo${i}`);
  q.want('logo9', true);
  net.open.get('logo0')!.ok();
  await tick();
  assert.equal(net.asked[2], 'logo9');
});

test('logos del mapa: si uno falla sigue con los demás y el pin deja de esperar', async () => {
  const net = fakeNet();
  const q = createLogoQueue(net.load, 1);
  const a = q.want('a');
  q.want('b');
  net.open.get('a')!.fail();
  await a;
  assert.equal(q.isReady('a'), true);
  assert.deepEqual(net.asked, ['a', 'b']);
});
