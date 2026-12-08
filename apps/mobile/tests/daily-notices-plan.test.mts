// lib/daily-notices-plan.ts: hasta 3 avisos al día (entra + racha/avance + reenganche), textos que rotan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { planDailyNotices, usualHour, DAYS_AHEAD, DEFAULT_HOUR, ENTRA_DAYS } from '../src/lib/daily-notices-plan.ts';

const morning = new Date(2026, 10, 30, 9, 0); // lunes

test('nunca más de 3 avisos por día', () => {
  const plan = planDailyNotices(morning, { streak: 3, stepsToday: 0, goal: 6000, hour: 17 });
  const perDay = new Map<number, number>();
  for (const p of plan) perDay.set(p.date.getDate(), (perDay.get(p.date.getDate()) ?? 0) + 1);
  assert.ok([...perDay.values()].every((n) => n <= 3));
  assert.equal(new Set(plan.map((p) => p.id)).size, plan.length);
});

test('el aviso de entrar sale todos los días y el de reenganche solo desde el 2.º día, lejos del de entrar', () => {
  const plan = planDailyNotices(morning, { streak: 0, stepsToday: 0, goal: 6000, hour: 17 });
  const vuelta = plan.filter((p) => p.id.endsWith('-vuelta'));
  assert.equal(plan.filter((p) => p.id.endsWith('-entra')).length, DAYS_AHEAD + 1);
  assert.equal(vuelta.length, DAYS_AHEAD - 1);
  assert.ok(vuelta.every((p) => p.date.getHours() === 12 && p.title.length > 0));
  assert.ok(vuelta.some((p) => p.title.includes('Yo no te olvidé')) || vuelta.length < 4);
  const temprano = planDailyNotices(morning, { streak: 0, stepsToday: 0, goal: 6000, hour: 10 });
  assert.ok(temprano.filter((p) => p.id.endsWith('-vuelta')).every((p) => p.date.getHours() === 16 && p.date.getMinutes() === 30));
});

test('la racha sale todos los días con racha viva y a las 20:00', () => {
  const plan = planDailyNotices(morning, { streak: 4, stepsToday: 0, goal: 6000, hour: 17, aliento: false });
  assert.equal(plan.length, DAYS_AHEAD + 1);
  assert.ok(plan.every((p) => p.date.getHours() === 20));
});

test('si hoy ya cumplió la meta, no hay avisos de hoy', () => {
  const plan = planDailyNotices(morning, { streak: 3, stepsToday: 6000, goal: 6000, hour: 17 });
  assert.ok(plan.every((r) => r.date.getDate() !== 30));
});

test('sin racha viva no hay aviso de racha; con todo apagado no sale nada', () => {
  assert.equal(planDailyNotices(morning, { streak: 1, stepsToday: 0, goal: 6000, hour: 17, aliento: false }).length, 0);
  assert.equal(planDailyNotices(morning, { streak: 5, stepsToday: 0, goal: 6000, hour: 17, racha: false, aliento: false }).length, 0);
});

test('hora usual: mediana, entre 10 y 18; pocos datos = 18', () => {
  assert.equal(usualHour([7, 8]), DEFAULT_HOUR);
  assert.equal(usualHour([6, 6, 7]), 10);
  assert.equal(usualHour([23, 23, 22]), 18);
  assert.equal(usualHour([12, 13, 12, 18]), 13);
});

test('lo que ya pasó hoy no se programa', () => {
  const plan = planDailyNotices(new Date(2026, 10, 30, 21, 0), { streak: 4, stepsToday: 0, goal: 6000, hour: 17 });
  assert.ok(plan.every((p) => p.date.getDate() !== 30));
});
