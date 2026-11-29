// lib/daily-notices-plan.ts: un solo aviso diario a la hora usual, textos que rotan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { planDailyNotices, usualHour, DAYS_AHEAD, DEFAULT_HOUR } from '../src/lib/daily-notices-plan.ts';

const morning = new Date(2026, 10, 30, 9, 0);

test('un solo aviso por día', () => {
  const plan = planDailyNotices(morning, { streak: 3, stepsToday: 0, goal: 6000, hour: 19 });
  assert.equal(plan.length, DAYS_AHEAD + 1);
  assert.equal(new Set(plan.map((p) => p.id)).size, plan.length);
});

test('si hoy ya cumplió la meta, no hay aviso de hoy', () => {
  const plan = planDailyNotices(morning, { streak: 3, stepsToday: 6000, goal: 6000, hour: 19 });
  assert.equal(plan.length, DAYS_AHEAD);
  assert.ok(plan.every((r) => r.date.getDate() !== 30));
});

test('los textos rotan: días seguidos no repiten', () => {
  const plan = planDailyNotices(morning, { streak: 0, stepsToday: 0, goal: 6000, hour: 19 });
  const titles = plan.map((p) => p.title);
  for (let i = 1; i < titles.length; i++) assert.notEqual(titles[i], titles[i - 1]);
});

test('con todo apagado no sale nada', () => {
  assert.equal(planDailyNotices(morning, { streak: 5, stepsToday: 0, goal: 6000, hour: 19, racha: false, aliento: false }).length, 0);
});

test('solo racha: sin racha viva no hay aviso', () => {
  assert.equal(planDailyNotices(morning, { streak: 0, stepsToday: 0, goal: 6000, hour: 19, aliento: false }).length, 0);
});

test('hora usual: mediana, entre 10 y 20; pocos datos = 19', () => {
  assert.equal(usualHour([7, 8]), DEFAULT_HOUR);
  assert.equal(usualHour([6, 6, 7]), 10);
  assert.equal(usualHour([23, 23, 22]), 20);
  assert.equal(usualHour([12, 13, 12, 18]), 13);
});

test('el aviso de hoy no se programa si la hora ya pasó', () => {
  const plan = planDailyNotices(new Date(2026, 10, 30, 21, 0), { streak: 0, stepsToday: 0, goal: 6000, hour: 19 });
  assert.equal(plan.length, DAYS_AHEAD);
});
