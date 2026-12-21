import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/useAuthStore';
import { DEFAULT_DAILY_GOAL, KCAL_PER_STEP, MIN_DAILY_GOAL, STEP_LENGTH_METERS } from '@/constants/business-rules';
import { dayKey, longestRun, monthName, splitMonthPoints } from '@/lib/share-stats';
import { GOAL_MAX, GOAL_STEP } from '@/components/GoalWheel';
import type { WrappedData, WrappedDay } from '@/components/wrapped/types';

// Los primeros días del mes se ofrece el Wrapped del mes que terminó.
export const WRAPPED_DAYS = 7;

// Primer día del mes que se puede ver como Wrapped (el mes pasado, durante los primeros WRAPPED_DAYS días del mes), o null.
export function wrappedMonthStart(now: Date = new Date()): Date | null {
  if (now.getDate() > WRAPPED_DAYS) return null;
  return new Date(now.getFullYear(), now.getMonth() - 1, 1);
}

function lastDay(first: Date) {
  return new Date(first.getFullYear(), first.getMonth() + 1, 0);
}

function addDays(key: string, n: number) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}

// Pasos por minuto al caminar a ritmo normal: con esto se estiman los minutos en movimiento (es un cálculo, no una medición).
const STEPS_PER_MINUTE = 100;

// Meta sugerida para el mes que viene: si cumplió la meta la mayoría de los días y su promedio la supera, sube de a poco
// (nunca más de 2.000 pasos de una vez). Si no, se queda igual: primero la constancia.
export function suggestNextGoal(goal: number, avgPerDay: number, daysMet: number, days: number): number {
  if (days <= 0 || daysMet / days < 0.6 || avgPerDay <= goal) return goal;
  const target = Math.min(goal + 2000, Math.max(goal + GOAL_STEP, avgPerDay * 1.05));
  return Math.min(GOAL_MAX, Math.ceil(target / GOAL_STEP) * GOAL_STEP);
}

// Todo sale de los datos propios de la persona (steps_daily y points_ledger) más dos funciones de lectura:
// su mejor puesto semanal del ranking global (my_best_weekly_rank, migración 0059) y su lugar entre todas las personas
// que caminaron ese mes (my_month_percentile, migración 0175). Si alguna todavía no está en la base, esa lámina no aparece.
// Quien empezó a caminar a mitad de mes (o después del reinicio del lanzamiento) se mide desde su primer día:
// los días de antes no cuentan como "sin meta".
export function useWrapped(first: Date | null) {
  const userId = useAuthStore((s) => s.session?.user.id);
  const goal = useAuthStore((s) => Math.max(s.profile?.daily_goal ?? DEFAULT_DAILY_GOAL, MIN_DAILY_GOAL));
  const monthKey = first ? dayKey(first) : null;

  return useQuery({
    queryKey: ['wrapped', userId, monthKey, goal],
    enabled: !!userId && !!first,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<WrappedData | null> => {
      const start = first!;
      const end = lastDay(start);
      const startKey = dayKey(start);
      const nextFirst = new Date(start.getFullYear(), start.getMonth() + 1, 1);
      const nextKey = dayKey(nextFirst);
      const prevKey = dayKey(new Date(start.getFullYear(), start.getMonth() - 1, 1));

      const [stepsRes, ledgerRes, rankRes, pctRes] = await Promise.all([
        supabase.from('steps_daily').select('day, steps, goal').eq('user_id', userId!).gte('day', prevKey).lt('day', nextKey),
        supabase.from('points_ledger').select('amount, reason').eq('user_id', userId!).gte('earned_at', start.toISOString()).lt('earned_at', nextFirst.toISOString()),
        supabase.rpc('my_best_weekly_rank', { p_month: startKey }),
        supabase.rpc('my_month_percentile', { p_month: startKey }),
      ]);
      if (stepsRes.error) throw stepsRes.error;
      if (ledgerRes.error) throw ledgerRes.error;

      const rows = stepsRes.data ?? [];
      const monthRows = rows.filter((r) => r.day >= startKey);
      const prevRows = rows.filter((r) => r.day < startKey);
      const byDay = new Map(monthRows.map((r) => [r.day, r.steps]));
      const goalByDay = new Map(monthRows.filter((r) => r.goal).map((r) => [r.day, Math.max(r.goal as number, MIN_DAILY_GOAL)]));
      // Si el mes anterior no tiene nada, cuenta desde su primer día con datos este mes.
      const firstKey = prevRows.length === 0 && monthRows.length ? monthRows.map((r) => r.day).sort()[0] : startKey;

      const len = end.getDate();
      const calendar: WrappedDay[] = Array.from({ length: len }, (_, i) => {
        const key = dayKey(new Date(start.getFullYear(), start.getMonth(), i + 1));
        const steps = byDay.get(key) ?? 0;
        return { key, day: i + 1, steps, before: key < firstKey, met: byDay.has(key) && steps >= (goalByDay.get(key) ?? goal) };
      });
      const counted = calendar.filter((c) => !c.before);
      const steps = counted.reduce((a, c) => a + c.steps, 0);
      if (steps <= 0) return null;

      let best: WrappedData['best'] = null;
      for (const c of counted) if (c.steps > 0 && (!best || c.steps > best.steps)) best = { key: c.key, steps: c.steps };
      const days = counted.length;
      const daysMet = counted.filter((c) => c.met).length;
      const avgPerDay = Math.round(steps / Math.max(days, 1));
      const prevSteps = prevRows.reduce((a, r) => a + r.steps, 0) || null;

      const rankRow = rankRes.error ? null : ((rankRes.data as { week_start: string; rank_position: number | string; participants: number | string }[] | null)?.[0] ?? null);
      const pctRow = pctRes.error ? null : ((pctRes.data as { rank_position: number | string; participants: number | string }[] | null)?.[0] ?? null);
      return {
        year: start.getFullYear(),
        monthIndex: start.getMonth(),
        monthName: monthName(start.getMonth()),
        nextMonthName: monthName((start.getMonth() + 1) % 12),
        prevMonthName: monthName((start.getMonth() + 11) % 12),
        steps,
        prevSteps,
        trendPct: prevSteps ? Math.round(((steps - prevSteps) / prevSteps) * 100) : null,
        avgPerDay,
        km: (steps * STEP_LENGTH_METERS) / 1000,
        kcal: Math.round(steps * KCAL_PER_STEP),
        minutes: Math.round(steps / STEPS_PER_MINUTE),
        days,
        daysMet,
        daysActive: counted.filter((c) => c.steps > 0).length,
        best,
        calendar,
        firstWeekday: (start.getDay() + 6) % 7,
        goal,
        run: longestRun(counted),
        rank: rankRow
          ? { weekStart: rankRow.week_start, weekEnd: addDays(rankRow.week_start, 6), position: Number(rankRow.rank_position), participants: Number(rankRow.participants) }
          : null,
        community: pctRow && Number(pctRow.participants) > 0 ? { position: Number(pctRow.rank_position), participants: Number(pctRow.participants) } : null,
        points: splitMonthPoints(ledgerRes.data ?? []),
        nextGoal: suggestNextGoal(goal, avgPerDay, daysMet, days),
      };
    },
  });
}
