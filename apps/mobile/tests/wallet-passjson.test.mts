// supabase/functions/wallet/passjson.ts (código REAL): lo que dice el pase de Apple Wallet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPassJson, coinsOn, fmt, nextPrizeText, PASS_TYPE_ID } from '../../../supabase/functions/wallet/passjson.ts';
import { barOn, stepsFontSize, stripSvg } from '../../../supabase/functions/wallet/strip.ts';

const snap = { steps: 6842, daily_goal: 8000, stamps: 6, goal: 10, points: 1250, streak: 12 };

test('los números salen con punto de miles, como en la app', () => {
  assert.equal(fmt(6842), '6.842');
  assert.equal(fmt(1250000), '1.250.000');
  assert.equal(fmt(0), '0');
  assert.equal(fmt(-5), '0');
});

test('próximo premio: cuántos canjes faltan', () => {
  assert.equal(nextPrizeText(6, 10), 'en 4 canjes');
  assert.equal(nextPrizeText(9, 10), 'en 1 canje');
  assert.equal(nextPrizeText(10, 10), 'Elige tu premio');
});

test('las monedas doradas siguen los sellos (aunque la tarjeta sea de 5)', () => {
  assert.equal(coinsOn({ stamps: 6, goal: 10 }), 6);
  assert.equal(coinsOn({ stamps: 0, goal: 10 }), 0);
  assert.equal(coinsOn({ stamps: 5, goal: 5 }), 10);
  assert.equal(coinsOn({ stamps: 3, goal: 5 }), 6);
  assert.equal(coinsOn({ stamps: 99, goal: 10 }), 10);
});

test('adelante no escribe nada el iPhone: pasos y Puntos van dibujados en la franja; lo demás va atrás', () => {
  const p = buildPassJson({ serial: 's1', authToken: 'tok', webServiceURL: 'https://x', teamId: 'TEAM', snapshot: snap });
  assert.equal(p.passTypeIdentifier, PASS_TYPE_ID);
  assert.equal(p.serialNumber, 's1');
  assert.equal(p.authenticationToken, 'tok');
  for (const k of ['headerFields', 'primaryFields', 'secondaryFields', 'auxiliaryFields']) assert.equal(k in p.storeCard, false, k);
  assert.equal('barcodes' in p, false);
  assert.equal(p.sharingProhibited, true);
  const back = Object.fromEntries(p.storeCard.backFields.map((f) => [f.key, f]));
  assert.equal(back.premio.value, 'en 4 canjes');
  assert.equal(back.racha.value, '12 días');
  assert.equal(back.meta.value, '8.000 pasos');
  assert.deepEqual(p.storeCard.backFields.filter((f) => 'changeMessage' in f).map((f) => f.key), ['premio']);
});

test('respaldo sin franja dibujada: el iPhone escribe Puntos y pasos', () => {
  const p = buildPassJson({ serial: 's', authToken: 't', webServiceURL: 'u', teamId: 'x', snapshot: snap, nativeText: true });
  assert.equal(p.storeCard.primaryFields?.[0].value, '6.842');
  assert.equal(p.storeCard.headerFields?.[0].value, '1.250');
});

test('franja: pasos, Puntos, tarjeta de fidelidad con barra de 10, meta y racha (sin monedas ni dorado)', () => {
  const svg = stripSvg(snap);
  assert.match(svg, /width="375" height="144"/);
  assert.match(svg, />6\.842</);
  assert.match(svg, />1\.250</);
  assert.match(svg, />TARJETA DE FIDELIDAD</);
  assert.match(svg, />6 de 10</);
  assert.match(svg, />8\.000</);
  assert.match(svg, />12 días</);
  assert.equal((svg.match(/fill="#62F0B6"\/>/g) ?? []).length, 6);
  assert.doesNotMatch(svg, /<image|<circle/);
  assert.match(stripSvg({ ...snap, stamps: 10 }), /TARJETA LLENA/);
  assert.match(stripSvg({ ...snap, streak: 1 }), />1 día</);
  assert.equal(barOn(3, 5), 6);
  assert.equal(stepsFontSize('6.842'), 38);
  assert.equal(stepsFontSize('123.456'), 33);
});

test('QR de invitación abajo con el link de siempre (5 Puntos por amigo)', () => {
  const p = buildPassJson({ serial: 's', authToken: 't', webServiceURL: 'u', teamId: 'x', snapshot: snap, invite: { userId: 'abc', firstName: 'Marcos' } });
  assert.equal(p.barcodes?.[0].format, 'PKBarcodeFormatQR');
  assert.equal(p.barcodes?.[0].message, 'https://caminaapp.com/r/abc');
  assert.equal(p.barcodes?.[0].altText, 'Camina con Marcos');
  assert.ok(p.storeCard.backFields.some((f) => f.key === 'invitar'));
  const sin = buildPassJson({ serial: 's', authToken: 't', webServiceURL: 'u', teamId: 'x', snapshot: snap, invite: { userId: 'abc' } });
  assert.equal(sin.barcodes?.[0].altText, 'Camina conmigo');
});

test('tarjeta llena: invita a elegir el premio', () => {
  const p = buildPassJson({ serial: 's', authToken: 't', webServiceURL: 'u', teamId: 'x', snapshot: { ...snap, stamps: 10 } });
  const premio = p.storeCard.backFields.find((f) => f.key === 'premio');
  assert.equal(premio?.label, 'Tarjeta llena');
  assert.equal(premio?.value, 'Elige tu premio');
});

test('racha de 1 día en singular', () => {
  const p = buildPassJson({ serial: 's', authToken: 't', webServiceURL: 'u', teamId: 'x', snapshot: { ...snap, streak: 1 } });
  assert.equal(p.storeCard.backFields.find((f) => f.key === 'racha')?.value, '1 día');
});
