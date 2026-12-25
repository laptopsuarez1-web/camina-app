// Pasos dobles en Android sin Health Connect: el contador del teléfono solo da el total del día y vuelve a 0 a medianoche.
// Se guarda cuánto marcaba al Empezar (`steps`) y la última lectura; al cambiar el día (una fiesta que sigue de madrugada)
// lo contado hasta esa última lectura queda en `carry` y se sigue sumando desde 0.
export type SensorBase = { day: string; steps: number; last?: number; carry?: number };

export function sensorSince(base: SensorBase, day: string, now: number): { steps: number; base: SensorBase } {
  const carry = base.carry ?? 0;
  const b: SensorBase = base.day === day
    ? { ...base, carry }
    : { day, steps: 0, carry: carry + Math.max(0, (base.last ?? base.steps) - base.steps) };
  return { steps: (b.carry ?? 0) + Math.max(0, now - b.steps), base: { ...b, last: now } };
}
