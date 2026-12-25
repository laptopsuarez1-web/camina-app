import { useEffect, useState } from 'react';

import { PULL_SCROLL } from '@/store/useRefreshStore';
import { PullBaifo } from '@/components/ui/PullBaifo';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { router, useLocalSearchParams } from 'expo-router';
import { View, ScrollView, Alert, AccessibilityInfo, Platform, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Users, Flame, CheckCircle2, IconBubble } from '@/components/icons';
import { useRetos, useClaimReto, type Reto } from '@/hooks/useRetos';
import { usePromotions, useJoinPromotion, type PromotionItem } from '@/hooks/usePromotions';
import { HeaderLight } from '@/components/ui/HeaderLight';
import { Glass } from '@/components/ui/Glass';
import { typo } from '@/theme/type';
import { ScreenTitle } from '@/components/ui/ScreenTitle';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState } from '@/components/ui/EmptyState';
import { BaifoMascot } from '@/components/ui/BaifoMascot';
import { celebrate } from '@/store/useCelebrationStore';
import { boliviaDate, boliviaTime, MONTHS } from '@/lib/promo';
import { useAuthStore } from '@/store/useAuthStore';
import { useTabBarSpace } from '@/components/ui/GlassTabBar';
import { friendlyServerError } from '@/lib/errors';
import { ChallengeCard, EventCard, PromoSheet, RetoCamina } from '@/components/promos/PromoCards';
import { useLastRutaWinners, useRuta } from '@/hooks/useRuta';
import { RutaPrizeCard } from '@/components/ruta/RutaPrizeCard';
import { RutaEventCard } from '@/components/ruta/RutaEventCard';
import { BoostEventSlot } from '@/components/boost/BoostSlots';
import { useNow } from '@/components/boost/BoostCards';
import { SummerEventCard } from '@/components/summer/SummerCards';
import { isSummerOn } from '@/lib/summer';

const TABS = [{ key: 'eventos', label: 'Eventos' }, { key: 'desafios', label: 'Desafíos' }] as const;

export default function EventosScreen() {
  const pull = usePullToRefresh();
  const tabSpace = useTabBarSpace();
  const { data: retos } = useRetos();
  const claim = useClaimReto();
  const { data: promos, isLoading: promosLoading, isError: promosError, refetch: refetchPromos } = usePromotions();
  const join = useJoinPromotion();
  const profile = useAuthStore((s) => s.profile);
  const params = useLocalSearchParams<{ tab?: string; evento?: string }>();
  // Viene de Inicio con ?tab=...; si la persona toca una pestaña, manda su elección.
  const [picked, setPicked] = useState<{ from: string | undefined; tab: 'eventos' | 'desafios' } | null>(null);
  const tab = picked && picked.from === params.tab ? picked.tab : params.tab === 'desafios' ? 'desafios' : 'eventos';
  const setTab = (t: 'eventos' | 'desafios') => setPicked({ from: params.tab, tab: t });
  const [open, setOpen] = useState<PromotionItem | null>(null);
  // Desde el mapa de Canjes: /eventos?evento=<id> abre directo la ficha de ese evento.
  useEffect(() => {
    if (!params.evento || !promos) return;
    const found = promos.find((x) => x.id === params.evento);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- abre la ficha pedida por el link (no es un bucle)
    if (found) setOpen(found);
    router.setParams({ evento: undefined });
  }, [params.evento, promos]);
  const { width } = useWindowDimensions();
  const cardSize = Math.min(width - 40, 380);
  const events = (promos ?? []).filter((p) => p.kind === 'evento');
  const challenges = (promos ?? []).filter((p) => p.kind === 'desafio' || p.kind === 'sorteo');
  // Ruta del mes: tarjeta grande arriba de los eventos. Solo aparece si hay al menos 3 locales que participan.
  const { data: ruta } = useRuta();
  const lastWinners = useLastRutaWinners(ruta?.month);
  const now = useNow();
  const showSummer = isSummerOn(now);
  const showRuta = !!ruta && (ruta.joined || ruta.eligible_count >= 3);

  async function handleJoin(p: PromotionItem) {
    try {
      await join.mutateAsync(p.id);
      if (p.kind === 'desafio') {
        // Desafío de un comercio: misma cinemática que en los grupos, con el logo del local en el centro del aro.
        setOpen(null);
        celebrate({
          kind: 'challenge-joined',
          name: p.title,
          me: { id: 'yo', name: profile?.full_name ?? 'Tú', photoUrl: profile?.photo_url ?? null },
          others: [],
          stake: 0,
          potBefore: 0,
          logoUrl: p.business?.logo_url ?? null,
          subtitle: `Tus pasos cuentan desde ahora.${p.business ? ` Desafío de ${p.business.name}.` : ''}`,
        });
        return;
      }
      if (p.kind === 'evento') {
        setOpen(null);
        const d = boliviaDate(p.starts_at);
        celebrate({
          kind: 'event-joined',
          title: p.title,
          day: d.day,
          month: MONTHS[d.month],
          when: boliviaTime(p.starts_at),
          place: p.place_name ?? p.place_address ?? undefined,
          placeUrl: p.place_url,
          participants: p.participants + 1,
        });
        return;
      }
      // iOS ignora accessibilityLiveRegion: se anuncia a mano que ya quedó anotado.
      if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility('Ya estás anotado');
      Alert.alert('¡Listo!', 'Ya eres parte del sorteo.');
    } catch (e) {
      Alert.alert('No pudimos anotarte', friendlyServerError(e, 'Intenta de nuevo.'));
    }
  }

  async function handleClaim(reto: Reto) {
    try {
      const points = await claim.mutateAsync(reto.id);
      celebrate({ kind: 'sheet', title: '¡Desafío completado!', body: `${reto.title}. ¡Bien hecho!`, points: Number(points) || reto.reward_points });
    } catch (e) {
      Alert.alert('No pudimos darte los Puntos', friendlyServerError(e, 'Intenta de nuevo.'));
    }
  }

  return (
    <View className="flex-1">
      <HeaderLight />
      <ScrollView {...PULL_SCROLL} refreshControl={pull} showsVerticalScrollIndicator={false} className="flex-1" contentContainerClassName="p-5 pt-3" contentContainerStyle={{ paddingBottom: tabSpace }}>
      <PullBaifo refreshing={pull.props.refreshing} />
      <ScreenTitle>Eventos</ScreenTitle>
      <Segmented options={TABS} value={tab} onChange={setTab} />
      <Text className="text-muted-light dark:text-muted-dark mb-4" style={typo.body}>
        {tab === 'eventos' ? 'Vive experiencias únicas con tus marcas favoritas' : 'Cumple los desafíos de Camina y súmate a los de tus marcas favoritas'}
      </Text>
      {tab === 'eventos' && (
        <View className="gap-4 mb-7 items-center">
          {showSummer && (
            <SummerEventCard width={cardSize} now={now} onOpen={() => router.push({ pathname: '/(tabs)/summer', params: { ver: undefined, dia: undefined, n: String(Date.now()) } })} onMap={() => router.push({ pathname: '/(tabs)/summer', params: { ver: 'mapa', dia: undefined, n: String(Date.now()) } })} />
          )}
          <BoostEventSlot width={cardSize} when="live" />
          {showRuta && (
            <RutaEventCard state={ruta} width={cardSize} onOpen={() => router.push('/(tabs)/ruta')} onParticipate={() => router.push({ pathname: '/(tabs)/ruta', params: { unirme: '1' } })} />
          )}
          {/* Ganadores del sorteo de la Ruta del mes pasado (cuando ya se sorteó). */}
          {lastWinners ? <View style={{ width: cardSize, marginTop: -12 }}><RutaPrizeCard prize={lastWinners} compact /></View> : null}
          <BoostEventSlot width={cardSize} when="soon" />
          {events.map((p) => <EventCard key={p.id} p={p} size={cardSize} onPress={() => setOpen(p)} />)}
        </View>
      )}
      {tab === 'desafios' && (<>
      <Text accessibilityRole="header" className="mb-1 text-text-light dark:text-text-dark" style={typo.section}>Desafíos Camina</Text>
      <Text className="text-[12.5px] text-muted-light dark:text-muted-dark mb-4 leading-relaxed">
        Cumple metas caminando y gana Puntos extra. Cada desafío se gana una sola vez.
      </Text>

      {(retos ?? []).length === 0 && (
        <Text className="text-[13px] text-muted-light dark:text-muted-dark">Pronto llega un desafío nuevo. Mientras, cuida tu racha para arrancar con todo.</Text>
      )}
      <View className="gap-3 mb-7">
        {(retos ?? []).map((reto) => (
          <RetoCamina
            key={reto.id}
            tone={reto.kind === 'referrals' ? 'violeta' : reto.kind === 'steps_streak' ? 'coral' : 'menta'}
            icon={
              reto.kind === 'referrals' ? (
                <IconBubble icon={Users} tone="purple" size={42} />
              ) : reto.kind === 'steps_streak' ? (
                <IconBubble icon={Flame} tone="aqua" size={42} />
              ) : (
                <IconBubble icon={CheckCircle2} tone="aqua" size={42} />
              )
            }
            title={reto.title}
            description={reto.description}
            reward={reto.reward_points}
            pct={reto.pct}
            met={reto.met}
            target={reto.target}
            claimable={reto.claimable}
            claimed={reto.claimed}
            claiming={claim.isPending && claim.variables === reto.id}
            onClaim={() => handleClaim(reto)}
          />
        ))}
      </View>
      <Text accessibilityRole="header" className="mb-1 text-text-light dark:text-text-dark" style={typo.section}>Desafíos de comercios</Text>
      <Text className="text-[12.5px] text-muted-light dark:text-muted-dark mb-4 leading-relaxed">
        Súmate, camina y gana premios de tus marcas favoritas.
      </Text>
      {challenges.length > 0 && (
        <View className="gap-4 mb-7">
          {challenges.map((p) => <ChallengeCard key={p.id} p={p} onPress={() => setOpen(p)} />)}
        </View>
      )}
      </>)}
      <PromoSheet p={open ? (promos ?? []).find((x) => x.id === open.id) ?? open : null} onClose={() => setOpen(null)} onJoin={handleJoin} joining={join.isPending} />

      {promosError && !promos && (
        <View className="mb-8">
          <EmptyState mascot="confundido"
            title="No pudimos cargar"
            text="Revisa tu conexión e intenta de nuevo."
            actionLabel="Reintentar"
            onAction={() => refetchPromos()}
          />
        </View>
      )}
      {!promosLoading && !promosError && (tab === 'eventos' ? events.length === 0 && !showRuta && !showSummer : challenges.length === 0) && (
        <Glass className="rounded-3xl items-center mb-8" style={{ paddingVertical: 34, paddingHorizontal: 24 }}>
          <BaifoMascot pose="camina" />
          <Text className="font-extrabold text-[20px] text-text-light dark:text-text-dark text-center" style={{ marginTop: 12 }}>
            {tab === 'eventos' ? 'Pronto habrá eventos' : 'Pronto habrá desafíos de comercios'}
          </Text>
          <Text className="text-muted-light dark:text-muted-dark text-[14px] text-center leading-5" style={{ marginTop: 6 }}>
            Mientras tanto, sigue caminando: cuando un comercio de tu ciudad publique uno, lo verás aquí.
          </Text>
        </Glass>
      )}

      </ScrollView>
    </View>
  );
}
