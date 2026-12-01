// supabase/functions/wallet/passjson.ts (código REAL): lo que dice el pase de Apple Wallet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPassJson, coinsOn, fmt, nextPrizeText, PASS_TYPE_ID } from '../../../supabase/functions/wallet/passjson.ts';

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

test('adelante solo van Puntos, pasos de hoy y la franja; lo demás va atrás', () => {
  const p = buildPassJson({ serial: 's1', authToken: 'tok', webServiceURL: 'https://x', teamId: 'TEAM', snapshot: snap });
  assert.equal(p.passTypeIdentifier, PASS_TYPE_ID);
  assert.equal(p.serialNumber, 's1');
  assert.equal(p.authenticationToken, 'tok');
  assert.equal(p.storeCard.primaryFields[0].value, '6.842');
  assert.equal(p.storeCard.headerFields[0].value, '1.250');
  assert.equal('secondaryFields' in p.storeCard, false);
  assert.equal('auxiliaryFields' in p.storeCard, false);
  assert.equal('barcodes' in p, false);
  assert.equal(p.sharingProhibited, true);
  const back = Object.fromEntries(p.storeCard.backFields.map((f) => [f.key, f]));
  assert.equal(back.premio.value, 'en 4 canjes');
  assert.equal(back.racha.value, '12 días');
  assert.equal(back.meta.value, '8.000 pasos');
  const all = [...p.storeCard.headerFields, ...p.storeCard.primaryFields, ...p.storeCard.backFields];
  assert.deepEqual(all.filter((f) => 'changeMessage' in f).map((f) => f.key), ['premio']);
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
