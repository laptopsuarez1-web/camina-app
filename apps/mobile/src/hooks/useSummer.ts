import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { readStepsBetween } from '@/hooks/useBoosts';
import { supabase } from '@/lib/supabase';
import type { Party } from '@/lib/summer';
import { lastNight, type NightSession } from '@/lib/summer-night';
import { useAuthStore } from '@/store/useAuthStore';

export type Goer = { day: string; user_id: string; full_name: string; photo_url: string | null; is_me: boolean };

// «Voy» (migración 0178). null = la base todavía no lo tiene: la app no muestra el botón.
export function useSummerGoing() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['summer-going', userId],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async (): Promise<Goer[] | null> => {
      const { data, error } = await supabase.rpc('summer_going');
      if (error?.code === 'PGRST202') return null;
      if (error) throw error;
      return (data ?? []) as Goer[];
    },
  });
}

// Cuánta gente va en total a cada fiesta, por fecha. El servidor solo manda las que ya juntaron 20 personas.
export function useSummerCounts() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['summer-going-counts', userId],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async (): Promise<Record<string, number>> => {
      const { data, error } = await supabase.rpc('summer_going_counts');
      if (error?.code === 'PGRST202') return {};
      if (error) throw error;
      return Object.fromEntries(((data ?? []) as { day: string; people: number }[]).map((r) => [r.day, r.people]));
    },
  });
}

export function useSummerGo() {
  const qc = useQueryClient();
  const userId = useAuthStore((s) => s.session?.user.id);
  const key = ['summer-going', userId];
  return useMutation({
    mutationFn: async ({ day, going }: { day: string; going: boolean }) => {
      const { error } = await supabase.rpc('summer_go', { p_day: day, p_going: going });
      if (error) throw error;
    },
    // El botón responde al toque; si el servidor falla, vuelve a como estaba.
    onMutate: async ({ day, going }) => {
      await qc.cancelQueries({ queryKey: key });
      const before = qc.getQueryData<Goer[] | null>(key);
      const rest = (before ?? []).filter((g) => !(g.is_me && g.day === day));
      qc.setQueryData(key, going ? [...rest, { day, user_id: userId!, full_name: '', photo_url: null, is_me: true }] : rest);
      return { before };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(key, ctx?.before),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: key });
      qc.invalidateQueries({ queryKey: ['summer-going-counts', userId] });
    },
  });
}

export type SummerNight = { party: Party; steps: number };

// Pasos desde que llegó a la fiesta hasta que terminó, leídos del teléfono. Si el teléfono no los tiene, los que contó el x2.
const NIGHTS = { from: Date.parse('2026-12-27T10:00:00Z'), to: Date.parse('2027-01-02T16:00:00Z') };
export function useSummerNight(now: number) {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['summer-night', userId],
    enabled: !!userId && now >= NIGHTS.from && now < NIGHTS.to,
    staleTime: 10 * 60_000,
    queryFn: async (): Promise<SummerNight | null> => {
      const { data, error } = await supabase
        .from('boost_sessions')
        .select('id, started_at, steps, boost_places!inner(address, starts_at, ends_at)')
        .eq('user_id', userId!)
        .gte('started_at', '2026-12-26T16:00:00Z');
      if (error) throw error;
      const night = lastNight((data ?? []) as unknown as NightSession[], Date.now());
      if (!night) return null;
      const phone = await readStepsBetween(night.sessionId, night.from, night.to).catch(() => 0);
      const steps = Math.max(phone, night.counted);
      return steps >= 100 ? { party: night.party, steps } : null;
    },
  });
}
