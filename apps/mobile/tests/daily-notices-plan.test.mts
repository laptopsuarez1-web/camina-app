// lib/daily-notices-plan.ts: máximo 2 avisos al día (racha + entra), textos que rotan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { planDailyNotices, usualHour, DAYS_AHEAD, DEFAULT_HOUR, ENTRA_DAYS } from '../src/lib/daily-notices-plan.ts';

const morning = new Date(2026, 10, 30, 9, 0); // lunes

test('nunca más de 2 avisos por día', () => {
  const plan = planDailyNotices(morning, { streak: 3, stepsToday: 0, goal: 6000, hour: 17 });
  const perDay = new Map<number, number>();
  for (const p of plan) perDay.set(p.date.getDate(), (perDay.get(p.date.getDate()) ?? 0) + 1);
  assert.ok([...perDay.values()].every((n) => n <= 2));
  assert.equal(new Set(plan.map((p) => p.id)).size, plan.length);
});

test('el aviso de entrar solo sale martes, jueves y sábado', () => {
  const plan = planDailyNotices(morning, { streak: 0, stepsToday: 0, goal: 6000, hour: 17 });
  assert.ok(plan.length > 0);
  assert.ok(plan.every((p) => ENTRA_DAYS.includes(p.date.getDay())));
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
