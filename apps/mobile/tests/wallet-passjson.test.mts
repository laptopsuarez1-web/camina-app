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

test('el pase lleva los datos de hoy y los avisos solo del premio', () => {
  const p = buildPassJson({ serial: 's1', authToken: 'tok', webServiceURL: 'https://x/v1', teamId: 'TEAM', snapshot: snap });
  assert.equal(p.passTypeIdentifier, PASS_TYPE_ID);
  assert.equal(p.serialNumber, 's1');
  assert.equal(p.authenticationToken, 'tok');
  assert.equal(p.storeCard.primaryFields[0].value, '6.842');
  assert.equal(p.storeCard.headerFields[0].value, '1.250');
  const row = Object.fromEntries([...p.storeCard.secondaryFields, ...p.storeCard.auxiliaryFields].map((f) => [f.key, f]));
  assert.equal(row.premio.value, 'en 4 canjes');
  assert.equal(row.racha.value, '12 días');
  assert.equal(row.meta.value, '8.000');
  const conAviso = [...p.storeCard.headerFields, ...p.storeCard.primaryFields, ...p.storeCard.secondaryFields, ...p.storeCard.auxiliaryFields].filter((f) => 'changeMessage' in f);
  assert.deepEqual(conAviso.map((f) => f.key), ['premio']);
});

// En un storeCard con franja, los campos secundarios y auxiliares van en UNA fila: con 4 campos largos el iPhone los corta.
test('la fila de abajo tiene 3 campos cortos (nada se corta)', () => {
  const p = buildPassJson({ serial: 's', authToken: 't', webServiceURL: 'u', teamId: 'x', snapshot: { ...snap, daily_goal: 12000, streak: 365 } });
  const row = [...p.storeCard.secondaryFields, ...p.storeCard.auxiliaryFields];
  assert.equal(row.length, 3);
  for (const f of row) {
    assert.ok(f.label.length <= 14, `etiqueta larga: ${f.label}`);
    assert.ok(f.value.length <= 15, `valor largo: ${f.value}`);
  }
});

test('el código QR de abajo es la invitación de la persona', () => {
  const p = buildPassJson({ serial: 's', authToken: 't', webServiceURL: 'u', teamId: 'x', snapshot: snap, userId: 'u-1' });
  assert.equal(p.barcodes?.[0].format, 'PKBarcodeFormatQR');
  assert.equal(p.barcodes?.[0].message, 'https://caminaapp.com/r/u-1');
  assert.equal(p.sharingProhibited, true);
  const sinUsuario = buildPassJson({ serial: 's', authToken: 't', webServiceURL: 'u', teamId: 'x', snapshot: snap });
  assert.equal('barcodes' in sinUsuario, false);
});

test('tarjeta llena: invita a elegir el premio', () => {
  const p = buildPassJson({ serial: 's', authToken: 't', webServiceURL: 'u', teamId: 'x', snapshot: { ...snap, stamps: 10 } });
  assert.equal(p.storeCard.secondaryFields[0].label, 'TARJETA LLENA');
  assert.equal(p.storeCard.secondaryFields[0].value, 'Elige tu premio');
});

test('racha de 1 día en singular', () => {
  const p = buildPassJson({ serial: 's', authToken: 't', webServiceURL: 'u', teamId: 'x', snapshot: { ...snap, streak: 1 } });
  assert.equal(p.storeCard.auxiliaryFields.find((f) => f.key === 'racha')?.value, '1 día');
});
