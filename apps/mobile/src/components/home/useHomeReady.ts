import { useEffect, useState } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { usePointsBalance, usePointsExpiringSoon } from '@/hooks/usePoints';
import { useBenefits, useMyRedemptions } from '@/hooks/useBenefits';
import { useStreaks } from '@/hooks/useStreak';
import { useRuta } from '@/hooks/useRuta';
import { useSeason } from '@/hooks/useSeason';
import { useBoostPlaces, useOpenBoost } from '@/hooks/useBoosts';
import { usePromotions } from '@/hooks/usePromotions';
import { useGroups } from '@/hooks/useGroups';
import { useWeeklyGoalReto } from '@/hooks/useRetos';
import { useMyWeeklyRank } from '@/hooks/useGlobalRanking';

// Tope de espera: con internet lenta Inicio igual se abre (lo que falte aparece después), nunca se queda en la carga.
export const HOME_READY_MAX_MS = 2500;

// Lo que Inicio muestra arriba de todo (Puntos, racha, Ruta, Aguinaldo, Pasos dobles, anuncios, premios, tu semana).
// Se pide mientras sigue la pantalla de carga con el logo, con los mismos hooks que Inicio (comparten la caché):
// así Inicio aparece completo de una vez, en vez de armarse a los saltos (Puntos en 0, racha en 0, tarjetas que
// empujan todo hacia abajo al llegar).
export function useHomeReady(): boolean {
  const queries: Pick<UseQueryResult, 'isPending' | 'fetchStatus'>[] = [
    usePointsBalance(),
    useStreaks(),
    useBenefits(),
    useMyRedemptions(),
    useRuta(),
    useSeason(),
    useBoostPlaces(),
    useOpenBoost(),
    usePromotions(),
    usePointsExpiringSoon(14),
    useGroups(),
    useWeeklyGoalReto(),
    useMyWeeklyRank(),
  ];
  // Una consulta desactivada (sin datos que pedir) no se espera; una que falló tampoco (deja de estar pendiente).
  const loaded = queries.every((q) => !q.isPending || q.fetchStatus === 'idle');
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setTimedOut(true), HOME_READY_MAX_MS);
    return () => clearTimeout(t);
  }, []);
  return loaded || timedOut;
}
