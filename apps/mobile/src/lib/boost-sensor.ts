// Pasos dobles en Android sin Health Connect: el contador del teléfono solo da el total del día y vuelve a 0 a medianoche.
// Se guarda cuánto marcaba al Empezar (`steps`) y la última lectura; al cambiar el día (una fiesta que sigue de madrugada)
// lo contado hasta esa última lectura queda en `carry` y se sigue sumando desde 0.
export type SensorBase = { day: string; steps: number; last?: number; carry?: number };

// En una fiesta los pasos se activan una vez y cuentan hasta que termina, aunque Camina esté cerrada: se leen hasta ahora
// (o hasta el final) sin mirar dónde está la persona. En los demás lugares, solo hasta la última revisión adentro.
export function boostUntil(allNight: boolean, inside: boolean, endsAt: string, lastInsideAt: string, now: number): Date {
  if (allNight) return new Date(Math.min(now, Date.parse(endsAt)));
  return new Date(inside ? now : Date.parse(lastInsideAt));
}

// El contador no puede mirar hacia atrás: después de la fiesta sirve unas horas (hasta el mediodía), no todo el día siguiente.
export const SENSOR_AFTER_NIGHT_MS = 6 * 3600_000;

export function sensorSince(base: SensorBase, day: string, now: number): { steps: number; base: SensorBase } {
  const carry = base.carry ?? 0;
  const b: SensorBase = base.day === day
    ? { ...base, carry }
    : { day, steps: 0, carry: carry + Math.max(0, (base.last ?? base.steps) - base.steps) };
  return { steps: (b.carry ?? 0) + Math.max(0, now - b.steps), base: { ...b, last: now } };
}
