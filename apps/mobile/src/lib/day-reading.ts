// Una lectura de pasos lleva el día (Bolivia) en que se pidió. Pasada la medianoche, una lectura de ayer que
// siga en memoria vale 0: si no, al mezclar las fuentes (Salud y sensor) los pasos de ayer se mandaban como de hoy
// y el total del día quedaba "congelado" hasta superarlos.
export type DayReading = { day: string; value: number } | null;

// null = todavía no hay ninguna lectura; 0 = la que hay es de otro día.
export function stepsOfDay(reading: DayReading, today: string): number | null {
  if (!reading) return null;
  return reading.day === today ? reading.value : 0;
}
