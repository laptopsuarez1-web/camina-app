import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/useAuthStore';
import { refreshRankings } from '@/lib/ranking-refresh';
import { registerDevice } from '@/lib/device';
import { boliviaStartOfDay } from '@/lib/bolivia';

// Medianoche local del dispositivo como instante exacto (con zona), para filtrar "hoy" bien en la base.
function startOfTodayISO() {
  return boliviaStartOfDay().toISOString();
}

export function usePointsBalance() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['points-balance', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('user_points_balance', { p_user_id: userId! });
      if (error) throw error;
      return data as number;
    },
    staleTime: 15_000,
  });
}

// Sincroniza los pasos leídos del podómetro contra el servidor, que acredita
// Puntos (con el tope diario) de forma idempotente.
export function useSyncSteps() {
  const userId = useAuthStore((s) => s.session?.user.id);
  const queryClient = useQueryClient();

  return useMutation({
    // `day`: el día (Bolivia) en que se leyeron esos pasos. Se manda ese día y no el de «ahora», para que unos pasos de ayer
    // nunca se guarden como de hoy si la app pasó la medianoche abierta o en segundo plano.
    mutationFn: async ({ steps, day }: { steps: number; day: string }) => {
      if (!userId) throw new Error('Sin sesión');
      // El servidor solo suma pasos si el celular ya está registrado para esta cuenta (un celular, una cuenta).
      await registerDevice(userId);
      const { data, error } = await supabase.rpc('earn_points_from_steps', {
        p_user_id: userId,
        p_day: day,
        p_steps: steps,
      });
      if (error) throw error;
      return data as number;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['points-balance', userId] });
      refreshRankings(queryClient);
    },
  });
}

// Puntos ganados hoy, de cualquier origen (pasos, referidos, retos) — no solo
// los de pasos que ya se ven en el aro de Inicio.
export function usePointsToday() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['points-today', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('points_ledger')
        .select('amount, earned_at')
        .eq('user_id', userId!)
        .gte('earned_at', startOfTodayISO());
      if (error) throw error;
      return (data ?? []).reduce((sum, row) => sum + row.amount, 0);
    },
  });
}

// El lote de Puntos que vence más pronto — para el aviso "N puntos vencen en
// M días" (mismo criterio de vigencia que POINTS_TTL_DAYS, ver 0001_init.sql).
export function usePointsExpiringSoon(withinDays = 30) {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['points-expiring-soon', userId, withinDays],
    enabled: !!userId,
    queryFn: async () => {
      // El servidor ya descuenta lo que gastaste: solo cuenta puntos que de verdad se van a perder.
      const { data, error } = await supabase.rpc('points_expiring_soon', { p_within_days: withinDays });
      if (error) throw error;
      const row = (data as { amount: number; days: number }[] | null)?.[0];
      if (!row || !row.amount) return null;
      return { amount: row.amount, days: row.days };
    },
  });
}

export function usePointsLedger() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['points-ledger', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('points_ledger')
        .select('*')
        .eq('user_id', userId!)
        .order('earned_at', { ascending: false })
        .limit(30);
      if (error) throw error;
      return data;
    },
  });
}
