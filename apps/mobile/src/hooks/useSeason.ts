import { localDay } from '@/lib/format';
import { useRuta } from '@/hooks/useRuta';
import { DAILY_POINTS_CAP, POINTS_PER_STEP_UNIT } from '@/constants/business-rules';

// ¿Hoy es Día doble? El que se ganó en la Ruta del mes.
// Ese día cada 500 pasos dan 1 Punto y el tope es 40 (lo mismo que hace el servidor en earn_points_from_steps).
export function useDoubleToday() {
  const { data: ruta } = useRuta();
  return !!ruta?.double_day && ruta.double_day === localDay();
}

export function pointsForSteps(steps: number, double: boolean) {
  const per = double ? POINTS_PER_STEP_UNIT / 2 : POINTS_PER_STEP_UNIT;
  const cap = double ? DAILY_POINTS_CAP * 2 : DAILY_POINTS_CAP;
  return { points: Math.min(Math.floor(steps / per), cap), per, cap };
}
