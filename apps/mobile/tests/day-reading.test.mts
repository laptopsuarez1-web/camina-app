import test from 'node:test';
import assert from 'node:assert/strict';
import { stepsOfDay } from '../src/lib/day-reading.ts';

test('una lectura de ayer no cuenta como pasos de hoy', () => {
  assert.equal(stepsOfDay(null, '2026-12-22'), null);
  assert.equal(stepsOfDay({ day: '2026-12-21', value: 14731 }, '2026-12-22'), 0);
  assert.equal(stepsOfDay({ day: '2026-12-22', value: 300 }, '2026-12-22'), 300);
});
