// Datos del resumen del mes ("Tu diciembre en Camina"). Todo sale de los pasos propios de la persona (steps_daily),
// de su libro de Puntos y de dos funciones de lectura en Supabase (mejor puesto semanal y percentil del mes).
export type WrappedDay = {
  key: string; // "2026-12-14"
  day: number; // 14
  steps: number;
  met: boolean; // cumplió su meta ese día
  before: boolean; // todavía no caminaba con Camina (antes de su primer día del mes)
};

export type WrappedData = {
  year: number;
  monthIndex: number; // 0 = enero
  monthName: string; // "diciembre"
  nextMonthName: string; // "enero"
  prevMonthName: string;
  steps: number;
  prevSteps: number | null; // pasos del mes anterior (null si no hay)
  trendPct: number | null; // contra el mes anterior
  avgPerDay: number; // promedio sobre los días que estuvo en Camina
  km: number;
  kcal: number;
  minutes: number; // minutos en movimiento, estimados a partir de los pasos
  days: number; // días del mes desde que empezó a caminar con Camina
  daysMet: number;
  daysActive: number; // días con al menos un paso
  best: { key: string; steps: number } | null;
  calendar: WrappedDay[]; // un día por casilla del mes, en orden
  firstWeekday: number; // 0 = lunes, la columna donde cae el día 1
  goal: number;
  run: { length: number; from: string | null; to: string | null };
  rank: { weekStart: string; weekEnd: string; position: number; participants: number } | null;
  // Lugar entre todas las personas que caminaron con Camina ese mes (función my_month_percentile). null si no está.
  community: { position: number; participants: number } | null;
  points: { steps: number; bonus: number; total: number };
  nextGoal: number; // meta sugerida para el mes que viene
};
