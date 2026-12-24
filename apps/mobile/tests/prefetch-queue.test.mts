import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPrefetcher } from '../src/lib/prefetch-queue.ts';

function fake(saved: string[] = []) {
  const disk = new Set(saved);
  const downloaded: string[] = [];
  const prefetch = createPrefetcher(
    async (u) => disk.has(u),
    async (urls) => { urls.forEach((u) => { downloaded.push(u); disk.add(u); }); return true; },
  );
  return { prefetch, downloaded };
}

test('las fotos ya guardadas no se vuelven a bajar', async () => {
  const f = fake(['a']);
  await f.prefetch(['a', 'b', null, 'b']);
  await f.prefetch(['a', 'b']);
  assert.deepEqual(f.downloaded, ['b']);
});

test('dos pantallas a la vez bajan cada foto una sola vez', async () => {
  const f = fake();
  await Promise.all([f.prefetch(['a', 'b']), f.prefetch(['b', 'c'])]);
  assert.deepEqual(f.downloaded.sort(), ['a', 'b', 'c']);
});

test('si la bajada falla, se puede volver a intentar', async () => {
  let tries = 0;
  const prefetch = createPrefetcher(async () => false, async () => { tries++; throw new Error('sin señal'); });
  await prefetch(['a']);
  await prefetch(['a']);
  assert.equal(tries, 2);
});
