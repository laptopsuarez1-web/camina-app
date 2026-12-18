import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { DEFAULT_CITY } from '@/constants/cities';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/useAuthStore';
import type { Benefit, Business, LocalCodeResult, Redemption, StoryShare } from '@/lib/database.types';

export type BenefitWithBusiness = Benefit & { business: Business };

// Solo se muestran los comercios de la ciudad de la persona (por defecto Tarija).
export function useBenefits() {
  const city = useAuthStore((s) => s.profile?.city ?? DEFAULT_CITY);
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['benefits', city, userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('benefits')
        // Hay dos relaciones entre benefits y businesses (benefits.business_id y businesses.loyalty_benefit_id):
        // sin indicar cuál, PostgREST responde 300 (ambiguo) y Canjes no carga.
        .select('*, business:businesses!benefits_business_id_fkey(*)')
        .eq('active', true);
      if (error) throw error;
      const all = (data as unknown as (BenefitWithBusiness & { fans_only?: boolean })[]).filter((b) => (b.business?.city ?? DEFAULT_CITY) === city && !b.business?.paused_at);
      // Premios solo para Fans (0083): se muestran solo a quien es Fan de ese local. El servidor igual lo vuelve a revisar al canjear.
      if (!all.some((b) => b.fans_only)) return all;
      const { data: mine } = await supabase.rpc('user_badges', { p_user: userId });
      const fanOf = new Set(((mine as { locals?: { business_id: string; level: string }[] } | null)?.locals ?? []).filter((l) => l.level === 'fan').map((l) => l.business_id));
      return all.filter((b) => !b.fans_only || fanOf.has(b.business_id));
    },
  });
}

// Comercios aprobados de la ciudad (la base solo muestra los aprobados). Canjes los usa para que un local
// aparezca en la lista y en el mapa aunque todavía no tenga ningún beneficio activo.
export function useApprovedBusinesses() {
  const city = useAuthStore((s) => s.profile?.city ?? DEFAULT_CITY);
  return useQuery({
    queryKey: ['approved-businesses', city],
    queryFn: async () => {
      // Solo se bajan los locales de la ciudad de la persona (los locales viejos sin ciudad son de la ciudad de lanzamiento).
      const base = supabase.from('businesses').select('*').eq('approved', true).is('paused_at', null);
      const { data, error } = await (city === DEFAULT_CITY ? base.or(`city.eq.${DEFAULT_CITY},city.is.null`) : base.eq('city', city));
      if (error) throw error;
      return (data as unknown as Business[]).filter((b) => (b.city ?? DEFAULT_CITY) === city);
    },
    staleTime: 60_000,
  });
}

// Cupones ya usados hoy por beneficio — para mostrar "Quedan X hoy" sin
// exponerle a cada usuario el historial de canjes de los demás.
export function useBenefitsRemainingToday() {
  return useQuery({
    queryKey: ['benefits-remaining-today'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('benefits_remaining_today');
      if (error) throw error;
      const map = new Map<string, number>();
      for (const row of data ?? []) map.set(row.benefit_id, row.redeemed_today);
      return map;
    },
    staleTime: 60_000,
  });
}

// Canjes de la semana y del mes por beneficio (para los topes semanal y mensual del comercio).
export function useBenefitsRemainingPeriod() {
  return useQuery({
    queryKey: ['benefits-remaining-period'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('benefits_remaining_period');
      if (error) throw error;
      const map = new Map<string, { week: number; month: number }>();
      for (const row of data ?? []) map.set(row.benefit_id, { week: row.redeemed_week, month: row.redeemed_month });
      return map;
    },
    staleTime: 60_000,
  });
}

// Cupos de los premios online: canjes ya usados y, si la tienda carga sus propios cupones (canal web), cuántos le quedan.
export type OnlineCupos = { redeemed: number; codesLeft: number | null };
export function useOnlineRedeemed() {
  return useQuery({
    queryKey: ['benefits-online-redeemed'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('benefits_online_redeemed');
      if (error) throw error;
      const map = new Map<string, OnlineCupos>();
      for (const row of data ?? []) map.set(row.benefit_id, { redeemed: row.redeemed, codesLeft: row.codes_left ?? null });
      return map;
    },
    staleTime: 60_000,
  });
}

export function useRedeemBenefit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (benefitId: string) => {
      const { data, error } = await supabase.rpc('redeem_benefit', { p_benefit_id: benefitId });
      if (error) throw error;
      return data as unknown as Redemption;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['points-balance'] });
      queryClient.invalidateQueries({ queryKey: ['points-ledger'] });
      queryClient.invalidateQueries({ queryKey: ['points-expiring-soon'] });
      queryClient.invalidateQueries({ queryKey: ['redemptions'] });
      queryClient.invalidateQueries({ queryKey: ['benefits-remaining-today'] });
      queryClient.invalidateQueries({ queryKey: ['benefits-online-redeemed'] });
      queryClient.invalidateQueries({ queryKey: ['camina-card'] });
    },
  });
}

// Canje con el código de 4 números del local: si todo está bien, queda confirmado en el acto.
export function useRedeemWithLocalCode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (args: { benefitId: string; code: string; lat: number | null; lng: number | null; mocked?: boolean }) => {
      const { data, error } = await supabase.rpc('redeem_with_local_code', {
        p_benefit_id: args.benefitId,
        p_code: args.code,
        p_lat: args.lat,
        p_lng: args.lng,
        p_mocked: args.mocked ?? false,
      });
      if (error) throw error;
      return data as unknown as LocalCodeResult;
    },
    onSuccess: (result) => {
      if (!result.ok) return;
      for (const key of ['points-balance', 'points-ledger', 'points-expiring-soon', 'redemptions', 'benefits-remaining-today', 'new-place-bonus', 'camina-card', 'benefit-branch-rules']) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
    // Si el servidor dice que se agotaron los cupos (también los de una sucursal), se actualizan los cupos en pantalla.
    onError: () => {
      queryClient.invalidateQueries({ queryKey: ['benefits-remaining-today'] });
      queryClient.invalidateQueries({ queryKey: ['benefit-branch-rules'] });
    },
  });
}

export function useRegenerateCode() {
  return useMutation({
    mutationFn: async (redemptionId: string) => {
      const { data, error } = await supabase.rpc('regenerate_redemption_code', {
        p_redemption_id: redemptionId,
      });
      if (error) throw error;
      return data as unknown as Redemption;
    },
  });
}

// Cuando el código de 15 minutos vence sin que el comercio lo confirme, esto
// cancela el canje y devuelve los Puntos (ver cancel_expired_redemption en
// supabase/migrations/0003_fixes.sql) — antes se perdían para siempre.
export function useCancelExpiredRedemption() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (redemptionId: string) => {
      const { data, error } = await supabase.rpc('cancel_expired_redemption', {
        p_redemption_id: redemptionId,
      });
      if (error) throw error;
      return data as unknown as Redemption;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['points-balance'] });
      queryClient.invalidateQueries({ queryKey: ['points-ledger'] });
      queryClient.invalidateQueries({ queryKey: ['points-expiring-soon'] });
      queryClient.invalidateQueries({ queryKey: ['redemptions'] });
    },
  });
}

export function useMyRedemptions() {
  return useQuery({
    queryKey: ['redemptions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('redemptions')
        .select('*, benefit:benefits(*), business:businesses(*)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

// Historias de Instagram que la persona ya mandó, por canje (para el botón de "Tus canjes").
export function useMyStoryShares() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['story-shares', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('story_shares').select('id, redemption_id, status').eq('user_id', userId!);
      if (error) throw error;
      const byRedemption: Record<string, Pick<StoryShare, 'id' | 'status'>> = {};
      for (const s of data ?? []) byRedemption[s.redemption_id] = { id: s.id, status: s.status };
      return byRedemption;
    },
  });
}
