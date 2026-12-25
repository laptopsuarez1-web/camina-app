// lib/summer.ts (fiestas Summer) y lib/boost-sensor.ts (pasos dobles que pasan la medianoche).
import test from 'node:test';
import assert from 'node:assert/strict';
import { PARTIES, currentParty, fitCamera, isPartyOver, isSummerOn, nextPartyLabel, withBoosts } from '../src/lib/summer.ts';
import { sensorSince } from '../src/lib/boost-sensor.ts';

const bo = (s: string) => Date.parse(`${s}:00-04:00`);

test('la fiesta de anoche sigue siendo la de hoy hasta las 8', () => {
  assert.equal(currentParty(bo('2026-12-27T02:00')).name, 'Welcome');
  assert.equal(isPartyOver(PARTIES[0], bo('2026-12-27T07:59')), false);
  assert.equal(currentParty(bo('2026-12-27T08:01')).name, 'Pano Summer');
  assert.equal(currentParty(bo('2027-01-01T10:00')).name, 'Año Nuevo');
});

test('texto de la próxima fiesta', () => {
  assert.deepEqual(nextPartyLabel(bo('2026-12-24T18:00')), { top: 'EMPIEZA', text: 'Este sábado' });
  assert.deepEqual(nextPartyLabel(bo('2026-12-25T01:00')), { top: 'MAÑANA', text: 'Welcome' });
  assert.deepEqual(nextPartyLabel(bo('2026-12-26T01:00')), { top: 'HOY', text: 'Welcome' });
  assert.deepEqual(nextPartyLabel(bo('2026-12-27T02:00')), { top: 'HOY', text: 'Welcome' });
});

test('Summer se apaga solo el 1 de enero a mediodía', () => {
  assert.equal(isSummerOn(bo('2027-01-01T11:59')), true);
  assert.equal(isSummerOn(bo('2027-01-01T12:00')), false);
});

test('el lugar cargado en la base manda, y solo el de Summer', () => {
  const row = { name: 'Hotel X', address: 'Fiesta Summer: Welcome', lat: -21.5, lng: -64.7, starts_at: '2026-12-27T00:00:00Z' };
  const w = withBoosts([{ ...row, address: 'Centro', name: 'Plaza' }, row])[0];
  assert.equal(w.venue, 'Hotel X');
  assert.equal(w.lat, -21.5);
  assert.equal(withBoosts([])[0].venue, null);
});

test('la cámara deja todos los puntos dentro del margen, también girada', () => {
  const pts = PARTIES.filter((p) => p.lat != null).map((p) => ({ lat: p.lat!, lng: p.lng! }));
  const pad = { top: 262, right: 74, bottom: 252, left: 74 };
  const world = (lat: number, lng: number, z: number) => {
    const s = 256 * 2 ** z, sin = Math.sin((lat * Math.PI) / 180);
    return { x: ((lng + 180) / 360) * s, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * s };
  };
  for (const h of [0, -46]) {
    const c = fitCamera(pts, 390, 844, pad, h);
    const o = world(c.latitude, c.longitude, c.zoom), a = (h * Math.PI) / 180;
    for (const p of pts) {
      const q = world(p.lat, p.lng, c.zoom), dx = q.x - o.x, dy = q.y - o.y;
      const x = 195 + dx * Math.cos(a) + dy * Math.sin(a), y = 422 - dx * Math.sin(a) + dy * Math.cos(a);
      assert.ok(x >= 73.9 && x <= 390 - 73.9, `x ${x}`);
      assert.ok(y >= 261.9 && y <= 844 - 251.9, `y ${y}`);
    }
  }
});

test('contador de Android: sigue sumando después de medianoche', () => {
  let r = sensorSince({ day: '2026-12-26', steps: 5000 }, '2026-12-26', 7000);
  assert.equal(r.steps, 2000);
  r = sensorSince(r.base, '2026-12-27', 300);
  assert.equal(r.steps, 2300);
  r = sensorSince(r.base, '2026-12-27', 900);
  assert.equal(r.steps, 2900);
});
