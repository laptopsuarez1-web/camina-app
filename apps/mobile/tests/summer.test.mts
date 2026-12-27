// lib/summer.ts (fiestas Summer) y lib/boost-sensor.ts (pasos dobles que pasan la medianoche).
import test from 'node:test';
import assert from 'node:assert/strict';
import { PARTIES, buyUrl, currentParty, fitCamera, isPartyOver, isSummerOn, summerPose, SUMMER_POSES, nearest, nextDouble, partyHour, sessionAt, nextPartyLabel, withBoosts, SALE_POINT, spotsOf, toScreen } from '../src/lib/summer.ts';
import { mountedViews, popView, pushView, type SummerView } from '../src/lib/summer-stack.ts';
import { lastNight } from '../src/lib/summer-night.ts';
import { BUBBLE, LABEL_H, placePins } from '../src/lib/summer-labels.ts';
import { boostUntil, sensorSince } from '../src/lib/boost-sensor.ts';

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
  const row = { name: 'Bodega X', address: 'Fiesta Summer: Pano Summer', lat: -21.5, lng: -64.7, starts_at: '2026-12-27T16:00:00Z' };
  const p = withBoosts([{ ...row, address: 'Centro', name: 'Plaza' }, row])[1];
  assert.equal(p.venue, 'Bodega X');
  assert.equal(p.lat, -21.5);
  assert.equal(withBoosts([])[1].venue, 'Bodegas Kohlberg');
});

test('Welcome: vale en las tres discotecas y no en el hotel descartado', () => {
  const row = { address: 'Fiesta Summer: Welcome', starts_at: '2026-12-26T16:00:00Z' };
  const w = withBoosts([
    { ...row, name: 'Hotel Los Parrales', lat: -21.51938, lng: -64.76039 },
    { ...row, name: 'Mango', lat: -21.539313, lng: -64.738062 },
    { ...row, name: 'Mónaco', lat: -21.5408, lng: -64.73687 },
    { ...row, name: 'Greenwood', lat: -21.536063, lng: -64.742188 },
  ])[0];
  assert.deepEqual(w.boosts.map((b) => b.name), ['Mango', 'Mónaco', 'Greenwood']);
  assert.equal(w.venue, 'Mango, Mónaco y Greenwood');
  assert.equal(nearest(w.spots!, { lat: -21.5361, lng: -64.7421 }).name, 'Greenwood');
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

test('un solo lugar: el mapa se acerca sin pasarse', () => {
  const c = fitCamera([{ lat: -21.5, lng: -64.7 }], 390, 844, { top: 100, right: 0, bottom: 100, left: 0 });
  assert.equal(c.zoom, 16);
  assert.ok(Math.abs(c.latitude + 21.5) < 1e-6 && Math.abs(c.longitude + 64.7) < 1e-6);
});

test('mapa: círculos y carteles nunca se enciman, a cualquier distancia y giro', () => {
  const screen = { left: 8, top: 223, right: 382, bottom: 610 };
  const pts = [...PARTIES.flatMap(spotsOf), SALE_POINT];
  const pad = { top: 251, right: 60, bottom: 270, left: 60 };
  const far = fitCamera(pts, 390, 844, pad, -46);
  let withLabel = 0;
  for (const zoom of [far.zoom - 0.5, far.zoom, 12, 13.5, 15]) {
    for (let h = -180; h < 180; h += 30) {
      const pins = pts.map((p, i) => ({ id: String(i), labelW: 150, first: i === 0, ...toScreen(p, { ...far, zoom }, 390, 844, h) }));
      const out = placePins(pins, screen);
      const boxes: { x: number; y: number; w: number; h: number }[] = [];
      for (const p of pins) {
        const o = out[p.id];
        boxes.push({ x: p.x + o.dx, y: p.y + o.dy, w: BUBBLE * 0.7, h: BUBBLE * 0.7 });
        if (o.label) { withLabel++; boxes.push({ x: p.x + o.label.x, y: p.y + o.label.y, w: 150, h: LABEL_H }); }
      }
      boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => {
        assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 0.5 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2 - 0.5, `encimados con zoom ${zoom} y giro ${h}`);
      }));
    }
  }
  assert.ok(withLabel > 100, `solo ${withLabel} carteles`);
});

test('cuenta regresiva: hasta la medianoche de la fiesta, y en vivo hasta las 6', () => {
  const at = (iso: string) => { const n = nextDouble(withBoosts([]), Date.parse(iso)); return n && [n.party.day, n.live, n.days, n.hours, n.minutes]; };
  assert.deepEqual(at('2026-12-25T23:44:00-04:00'), [26, false, 1, 0, 15]);
  assert.deepEqual(at('2026-12-26T23:58:30-04:00'), [26, false, 0, 0, 1]);
  assert.deepEqual(at('2026-12-27T03:00:00-04:00')?.slice(0, 2), [26, true]);
  assert.deepEqual(at('2026-12-27T06:00:00-04:00'), [27, false, 0, 17, 59]);
  assert.equal(at('2027-01-01T06:00:00-04:00'), null);
});

test('tu noche: solo fiestas Summer terminadas, la más nueva, desde que llegó', () => {
  const s = (id: string, day: number, started: string, steps: number, address = 'Fiesta Summer: X') => ({ id, started_at: started, steps, boost_places: { address, starts_at: `2026-12-${day}T16:00:00Z`, ends_at: `2026-12-${day + 1}T10:00:00Z` } });
  const list = [s('b', 26, '2026-12-27T04:00:00Z', 900), s('a', 26, '2026-12-27T01:00:00Z', 1500), s('c', 26, '2026-12-26T20:00:00Z', 7000, 'Plaza')];
  assert.equal(lastNight(list, Date.parse('2026-12-27T05:00:00Z')), null);
  const n = lastNight(list, Date.parse('2026-12-27T14:00:00Z'))!;
  assert.deepEqual([n.party.name, n.sessionId, n.counted, n.from.toISOString()], ['Welcome', 'a', 2400, '2026-12-27T01:00:00.000Z']);
  assert.equal(lastNight([...list, s('d', 27, '2026-12-28T02:00:00Z', 300)], Date.parse('2026-12-28T12:00:00Z'))!.party.day, 27);
  assert.equal(lastNight(list, Date.parse('2026-12-29T12:00:00Z')), null);
});

test('comprar abre WhatsApp con la fiesta escrita y sin precio', () => {
  const text = decodeURIComponent(buyUrl(PARTIES[0]));
  assert.equal(text, 'https://wa.me/59174167480?text=Hola, quiero entradas para Welcome, el sábado 26 de diciembre.');
  assert.ok(PARTIES.every((p) => !/Bs|\d{3}/.test(decodeURIComponent(buyUrl(p)).split('text=')[1])));
});

test('la fiesta elegida siempre muestra su nombre, y el cartel no tapa nada', () => {
  // Posiciones de la captura de un iPhone de 393 pt con «Ver todas».
  const at = { 31: [144, 263], 30: [160, 301], 26: [138, 328], 28: [178, 369], 29: [249, 511], 27: [231, 581] } as Record<string, number[]>;
  const w = { 31: 132, 30: 126, 26: 186, 28: 108, 29: 132, 27: 132 } as Record<string, number>;
  const screen = { left: 8, top: 235, right: 385, bottom: 618 };
  for (const chosen of Object.keys(at)) {
    const out = placePins(Object.keys(at).map((id) => ({ id, x: at[id][0], y: at[id][1], labelW: w[id], first: id === chosen })), screen);
    assert.ok(out[chosen].label, `sin cartel: ${chosen}`);
    const shown = Object.keys(at).filter((id) => out[id].label);
    assert.ok(shown.length >= 4, `con ${chosen} elegida solo ${shown.length} carteles`);
    for (const id of shown) {
      const cx = at[id][0] + out[id].label!.x, cy = at[id][1] + out[id].label!.y;
      assert.ok(cx - w[id] / 2 >= 8 && cx + w[id] / 2 <= 385 && cy - LABEL_H / 2 >= 235 && cy + LABEL_H / 2 <= 618);
      for (const o of Object.keys(at)) assert.ok(Math.abs(at[o][0] + out[o].dx - cx) >= (w[id] + BUBBLE) / 2 || Math.abs(at[o][1] + out[o].dy - cy) >= (LABEL_H + BUBBLE) / 2, `${id} tapa a ${o}`);
    }
  }
});

test('cada disco de la Welcome lleva una pose distinta del marciano, y las demás fiestas siempre tienen una', () => {
  const at = (date: string, lat: number, lng: number) => summerPose({ name: '', address: 'Fiesta Summer', lat, lng, starts_at: `${date}T16:00:00Z` });
  const welcome = PARTIES.find((p) => p.spots)!;
  assert.equal(new Set(welcome.spots!.map((s) => at(welcome.date, s.lat, s.lng))).size, 3);
  for (const p of PARTIES) { const n = at(p.date, p.lat ?? 0, p.lng ?? 0); assert.ok(n >= 0 && n < SUMMER_POSES); }
});

test('ningún cartel queda debajo del botón de centrar, y si el elegido estaba ahí se corre', () => {
  const button = { left: 317, top: 560, right: 393, bottom: 616 };
  const out = placePins([{ id: 'a', x: 250, y: 588, labelW: 100, first: true }], { left: 8, top: 200, right: 385, bottom: 620 }, [button]);
  const l = out.a.label!;
  const r = { left: 250 + l.x - 50, right: 250 + l.x + 50, top: 588 + l.y - LABEL_H / 2, bottom: 588 + l.y + LABEL_H / 2 };
  assert.ok(r.right <= button.left || r.left >= button.right || r.bottom <= button.top || r.top >= button.bottom);
});

test('Summer: la X saca solo la vista de arriba y la de abajo sigue armada', () => {
  const pagina: SummerView = { ver: 'pagina', sel: 26 }, fiesta: SummerView = { ver: 'fiesta', sel: 28 }, mapa: SummerView = { ver: 'mapa', sel: 28 };
  const two = pushView([pagina], fiesta);
  assert.deepEqual(mountedViews(two), [0, 1]);
  assert.equal(pushView(two, fiesta), two); // doble toque
  assert.deepEqual(popView(two), [pagina]);
  assert.deepEqual(popView([mapa]), [mapa]); // la primera no se saca: se sale de la pantalla
  const many = [pagina, mapa, fiesta, mapa];
  assert.deepEqual(mountedViews(many), [0, 2, 3]);
  assert.deepEqual(popView(many), [pagina, mapa, fiesta]);
});

test('en una fiesta cuenta toda la noche sin mirar dónde está; en una plaza, hasta la última revisión', () => {
  const ends = '2026-12-27T10:00:00Z', last = '2026-12-27T02:00:00Z';
  assert.equal(+boostUntil(true, false, ends, last, bo('2026-12-27T01:30')), bo('2026-12-27T01:30'));
  assert.equal(+boostUntil(true, false, ends, last, bo('2026-12-27T09:00')), bo('2026-12-27T06:00'));
  assert.equal(+boostUntil(false, false, ends, last, bo('2026-12-27T01:30')), bo('2026-12-26T22:00'));
  assert.equal(+boostUntil(false, true, ends, last, bo('2026-12-27T01:30')), bo('2026-12-27T01:30'));
});

test('Welcome: activar en una disco vale para las 3, y no para otra fiesta', () => {
  const row = (id: string, address: string, ends_at = '2026-12-27T10:00:00Z') => ({ id, address, ends_at });
  const places = [row('m', 'Fiesta Summer: Welcome'), row('g', 'Fiesta Summer: Welcome'), row('k', 'Fiesta Summer: Pano Summer', '2026-12-28T10:00:00Z'), row('p', 'Centro'), row('q', 'Centro')];
  const s = { place_id: 'm' };
  assert.equal(sessionAt(places[1], s, places)?.place_id, 'g');
  assert.equal(sessionAt(places[2], s, places)?.place_id, 'm');
  assert.equal(sessionAt(places[4], { place_id: 'p' }, places)?.place_id, 'p');
  assert.equal(sessionAt(places[1], null, places), null);
});

test('Welcome desde las 23:59 sigue siendo la fiesta del 26', () => {
  const w = withBoosts([{ name: 'Mango', address: 'Fiesta Summer: Welcome', lat: -21.539313, lng: -64.738062, starts_at: '2026-12-27T03:59:00Z', ends_at: '2026-12-27T10:00:00Z' }]);
  assert.equal(w[0].boosts.length, 1);
  assert.equal(w[1].boosts.length, 0);
  assert.equal(nextDouble(w, bo('2026-12-26T18:59'))?.hours, 5);
  assert.equal(nextDouble(w, bo('2026-12-27T00:01'))?.live, true);
});

test('las fiestas dicen 12 AM a 6 AM, nunca 23:59', () => {
  assert.equal(partyHour('2026-12-28T03:59:00Z'), '12 AM');
  assert.equal(partyHour('2026-12-28T04:00:00Z'), '12 AM');
  assert.equal(partyHour('2026-12-28T10:00:00Z'), '6 AM');
  assert.equal(partyHour('2026-12-28T01:30:00Z'), '9:30 PM');
});
