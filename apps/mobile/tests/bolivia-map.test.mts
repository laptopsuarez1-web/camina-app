import test from 'node:test';
import assert from 'node:assert/strict';
import { backToBolivia, BOLIVIA, boliviaMinZoom, inBolivia } from '../src/lib/bolivia-map.ts';

const view = (latitude: number, longitude: number, d: number) => ({ latitude, longitude, latitudeDelta: d, longitudeDelta: d });
const CITIES = { Tarija: [-21.53, -64.73], 'Santa Cruz': [-17.78, -63.18], 'La Paz': [-16.5, -68.15], Cochabamba: [-17.39, -66.16], Yacuiba: [-22.02, -63.68], Bermejo: [-22.73, -64.34], Cobija: [-11.03, -68.77], 'Puerto Suárez': [-18.96, -57.8] };

test('mapa: en las ciudades, con el zoom normal, el mapa no se mueve solo', () => {
  for (const [name, [lat, lng]] of Object.entries(CITIES)) {
    assert.ok(inBolivia(lat, lng), name);
    for (const d of [0.006, 0.045, 0.3]) assert.equal(backToBolivia(view(lat, lng, d)), null, `${name} ${d}`);
  }
});

test('mapa: al irse a otro país vuelve adentro, y no rebota de nuevo', () => {
  for (const [lat, lng] of [[-34.6, -58.4], [40.4, -3.7], [-12, -77], [4.6, -74]]) {
    for (const d of [0.05, 2, 12]) {
      const c = backToBolivia(view(lat, lng, d))!;
      assert.ok(inBolivia(c.latitude, c.longitude));
      assert.equal(backToBolivia(view(c.latitude, c.longitude, d)), null);
    }
  }
});

test('mapa: lo más lejos que se puede ver es Bolivia entera', () => {
  for (const w of [360, 390, 430]) {
    const lngSeen = (w * 360) / (256 * 2 ** boliviaMinZoom(w));
    assert.ok(Math.abs(lngSeen - (BOLIVIA.east - BOLIVIA.west)) < 0.01);
  }
});
