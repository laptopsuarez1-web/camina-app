import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

// En iPhone con Google Maps, `minZoomLevel` sin `maxZoomLevel` cierra la app: la librería manda máximo 0 y el SDK lanza
// NSRangeException porque el mínimo es mayor que el máximo (25 dic 2026, mapa Summer).
test('ningún mapa usa minZoomLevel sin maxZoomLevel', () => {
  const root = join(import.meta.dirname, '../src');
  const bad = (readdirSync(root, { recursive: true }) as string[])
    .filter((f) => f.endsWith('.tsx'))
    .filter((f) => {
      const code = readFileSync(join(root, f), 'utf8');
      return /\bminZoomLevel\b/.test(code) && !/\bmaxZoomLevel\b/.test(code);
    });
  assert.deepEqual(bad, []);
});
