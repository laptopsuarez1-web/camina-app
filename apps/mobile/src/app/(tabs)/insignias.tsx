import { useState } from 'react';

import { PULL_SCROLL } from '@/store/useRefreshStore';
import { PullBaifo } from '@/components/ui/PullBaifo';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { Alert, ScrollView, View } from 'react-native';
import { BadgeSheet } from '@/components/badges/BadgeSheet';
import { BadgeOrderSheet } from '@/components/badges/BadgeOrderSheet';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { Glass } from '@/components/ui/Glass';
import { ChevronLeft } from '@/components/icons';
import { RutaRing } from '@/components/ruta/RutaRing';
import { useTabBarSpace } from '@/components/ui/GlassTabBar';
import { LocalBadge } from '@/components/badges/LocalBadge';
import { PodiumBadge } from '@/components/badges/PodiumBadge';
import { MonthPodiumBadge } from '@/components/badges/MonthPodiumBadge';
import { PioneerBadge } from '@/components/badges/PioneerBadge';
import { useAuthStore } from '@/store/useAuthStore';
import { chosenKeys, levelLabel, nextLevel, podiumWeekLabel, useSetFeaturedBadge, useUserBadges, LEVELS, MAX_PROFILE_BADGES, type LocalBadgeT } from '@/hooks/useBadges';
import { rutaDone, rutaMonthName, rutaMonthShort, useRuta } from '@/hooks/useRuta';
import { friendlyServerError } from '@/lib/errors';
import { useThemeColors } from '@/theme/useThemeColors';

// Todas las insignias de una persona (las mías o, con ?u=, las de otra persona: son públicas).
export default function InsigniasScreen() {
  const pull = usePullToRefresh();
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  const theme = useThemeColors();
  const me = useAuthStore((s) => s.session?.user.id);
  const { u } = useLocalSearchParams<{ u?: string }>();
  const userId = u || me;
  const own = !u || u === me;
  const { data } = useUserBadges(userId);
  const setFeatured = useSetFeaturedBadge();
  const routes = data?.routes ?? [];
  // La Ruta de este mes, mientras la recorres: su insignia ya aparece (a medio llenar) y abre tu álbum.
  const { data: ruta } = useRuta();
  const current = own && ruta?.joined && !routes.some((r) => r.month === ruta.month) ? ruta : null;
  const locals = data?.locals ?? [];
  // Podio del ranking semanal (0139) y del mes (0141). Sin la migración, la sección no aparece.
  const podium = data?.podium;
  const podiumMonth = data?.podium_month;
  const [sheet, setSheet] = useState<LocalBadgeT | null>(null);
  const [ordering, setOrdering] = useState(false);

  // Elegidas para el perfil, en orden (hasta 5). Mantener presionada pone o saca una.
  const chosen = chosenKeys(data?.featured);
  async function feature(key: string) {
    if (!own) return;
    const next = chosen.includes(key) ? chosen.filter((k) => k !== key) : [...chosen, key];
    if (next.length > MAX_PROFILE_BADGES) {
      Alert.alert(`Máximo ${MAX_PROFILE_BADGES} insignias`, 'Mantén presionada una de las que ya elegiste para sacarla de tu perfil.');
      return;
    }
    try {
      await setFeatured.mutateAsync(next.length ? next.join(',') : null);
    } catch (e) {
      Alert.alert('No se pudo cambiar', friendlyServerError(e, 'Intenta de nuevo.'));
    }
  }

  return (
    <ScrollView {...PULL_SCROLL} refreshControl={pull} className="flex-1" style={{ flex: 1 }} showsVerticalScrollIndicator={false} alwaysBounceVertical contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: tabSpace + 16 }}>
      <PullBaifo refreshing={pull.props.refreshing} />
      <View className="flex-row items-center mb-4" style={{ gap: 12 }}>
        <Press accessibilityRole="button" accessibilityLabel="Volver" hitSlop={10} onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/perfil'))}
          className="w-10 h-10 rounded-full items-center justify-center bg-purple-light dark:bg-card-dark">
          <ChevronLeft size={20} color={theme.text} />
        </Press>
        <Text className="text-[24px] font-extrabold text-text-light dark:text-text-dark">{own ? 'Mis insignias' : 'Insignias'}</Text>
      </View>

      {own && (
        <>
          <Text className="text-[13px] text-muted-light dark:text-muted-dark mb-3 leading-5 text-center">
            Toca una insignia para ver cómo vas. Elige cuáles salen en tu perfil y en qué orden (hasta {MAX_PROFILE_BADGES}).
          </Text>
          {data ? (
            <Press accessibilityRole="button" onPress={() => setOrdering(true)} haptic="light" className="self-center rounded-full mb-5"
              style={{ paddingHorizontal: 20, paddingVertical: 10, backgroundColor: '#1F7A66' }}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 14 }}>Elegir y ordenar</Text>
            </Press>
          ) : null}
        </>
      )}

      {/* Pionero (0152): solo quien la tiene. Va arriba de todo: es la más especial y no se puede ganar después. */}
      {data?.pioneer ? (
        <Press accessibilityRole="button" accessibilityHint={own ? 'Mantén presionado para mostrarla en tu perfil' : undefined} onLongPress={() => feature('pionero')}>
          <Glass className="rounded-3xl p-4 mb-5 flex-row items-center" style={{ gap: 16, borderColor: 'rgba(98,240,182,0.45)', borderWidth: 1.5 }}>
            <PioneerBadge size={74} />
            <View className="flex-1">
              <Text className="text-[11px] font-extrabold" style={{ color: '#2FB98A', letterSpacing: 1.2 }}>INSIGNIA OFICIAL</Text>
              <Text className="text-[16px] font-extrabold text-text-light dark:text-text-dark">Pionero de Camina</Text>
              <Text className="text-[12.5px] text-muted-light dark:text-muted-dark leading-[18px]">{own ? 'Estuviste' : 'Estuvo'} desde antes del lanzamiento oficial. Esta insignia ya no se puede ganar.</Text>
              {chosen.includes('pionero') && <View style={{ alignSelf: 'flex-start' }}><OnProfile pos={chosen.indexOf('pionero') + 1} own={own} /></View>}
            </View>
          </Glass>
        </Press>
      ) : null}

      <Text className="text-[16px] font-bold text-center text-text-light dark:text-text-dark mb-3">Rutas del mes</Text>
      {current ? (
        <Press accessibilityRole="button" accessibilityLabel={`Tu Ruta de ${rutaMonthName(current.month)}: ver tu álbum`} onPress={() => router.push({ pathname: '/(tabs)/ruta-mes', params: { m: current.month } })}>
          <Glass className="rounded-3xl p-4 mb-4 flex-row items-center" style={{ gap: 14, borderColor: 'rgba(98,240,182,0.45)', borderWidth: 1.5 }}>
            <RutaRing size={70} done={rutaDone(current)} month={rutaMonthShort(current.month)} />
            <View className="flex-1">
              <Text className="text-[11px] font-extrabold" style={{ color: '#2FB98A', letterSpacing: 1.2 }}>EN CURSO</Text>
              <Text className="text-[16px] font-extrabold text-text-light dark:text-text-dark">Ruta de {rutaMonthName(current.month)}</Text>
              <Text className="text-[12.5px] text-muted-light dark:text-muted-dark">{rutaDone(current)} de 3 locales · toca para ver tu álbum de fotos</Text>
            </View>
          </Glass>
        </Press>
      ) : null}
      {routes.length === 0 ? (current ? null : (
        <Glass className="rounded-3xl p-4 mb-5 items-center">
          <RutaRing size={64} done={0} glow={false} />
          <Text className="text-[13px] text-muted-light dark:text-muted-dark text-center mt-2">Tu primera insignia está a una Ruta de distancia. Complétala y llévatela: cada mes hay una nueva.</Text>
        </Glass>
      )) : (
        <View className="flex-row flex-wrap justify-center mb-5" style={{ gap: 18 }}>
          {routes.map((r) => {
            const key = `ruta:${r.month}`;
            const pos = chosen.indexOf(key) + 1;
            return (
              <Press key={r.month} accessibilityRole="button" onPress={() => (own ? router.push({ pathname: '/(tabs)/ruta-mes', params: { m: r.month } }) : undefined)}
                onLongPress={() => feature(key)} className="items-center">
                <RutaRing size={78} done={3} month={rutaMonthShort(r.month)} themeMonth={r.month} />
                <Text className="text-[12px] font-bold mt-1.5 text-text-light dark:text-text-dark" style={{ textTransform: 'capitalize' }}>{rutaMonthName(r.month)}</Text>
                {pos > 0 && <OnProfile pos={pos} own={own} />}
              </Press>
            );
          })}
        </View>
      )}

      <Text className="text-[16px] font-bold text-center text-text-light dark:text-text-dark mb-3">Locales</Text>
      {locals.length === 0 ? (
        <Glass className="rounded-3xl p-4 mb-5">
          <Text className="text-[13px] text-muted-light dark:text-muted-dark text-center">Canjea en un local para ganar tu primera insignia de Visitante.</Text>
        </Glass>
      ) : (
        <View className="flex-row flex-wrap justify-center" style={{ gap: 10 }}>
          {locals.map((l) => {
            const key = `local:${l.business_id}`;
            const next = nextLevel(l.points);
            const pos = chosen.indexOf(key) + 1;
            return (
              <Press key={l.business_id} accessibilityRole="button" accessibilityHint={own ? 'Toca para ver cómo sumaste; mantén presionado para mostrarla en tu perfil' : undefined} onPress={() => setSheet(l)} onLongPress={() => feature(key)} style={{ width: '47.5%' }}>
                <Glass className="rounded-3xl items-center" style={{ paddingVertical: 16, paddingHorizontal: 10, borderWidth: pos > 0 ? 1.5 : 0, borderColor: '#62F0B6' }}>
                  <LocalBadge logoUrl={l.logo_url} name={l.name} level={l.level} size={60} />
                  <Text className="text-[14px] font-bold mt-3 text-text-light dark:text-text-dark" numberOfLines={1}>{l.name}</Text>
                  <Text className="text-[11.5px] text-muted-light dark:text-muted-dark text-center" numberOfLines={2}>
                    {next ? `${l.points} de ${next.target} para ${next.label}` : `${levelLabel(l.level)} · ${l.points} puntos de nivel`}
                  </Text>
                  {pos > 0 && <OnProfile pos={pos} own={own} />}
                </Glass>
              </Press>
            );
          })}
        </View>
      )}

      {/* Ranking, al final y aparte: cada sección solo aparece cuando ya ganó al menos una insignia de ese tipo. Sin ninguna, en tu perfil queda solo el título con un aviso. */}
      {own && data && !podium?.length && !podiumMonth?.length ? (
        <>
          <Text className="text-[16px] font-bold text-center text-text-light dark:text-text-dark mb-2 mt-7">Ranking</Text>
          <Text className="text-[13px] text-muted-light dark:text-muted-dark text-center mb-5">Aquí aparecerán tus insignias del ranking.</Text>
        </>
      ) : null}
      {podium && podium.length > 0 ? (
        <>
          <Text className="text-[16px] font-bold text-center text-text-light dark:text-text-dark mb-3 mt-7">Ranking semanal</Text>
          <View className="flex-row flex-wrap justify-center mb-5" style={{ gap: 18 }}>
            {podium.map((p) => {
              const key = `podio:${p.position}`;
              const pos = chosen.indexOf(key) + 1;
              return (
                <Press key={key} accessibilityRole="button" onPress={() => (own ? router.push({ pathname: '/(tabs)/grupos', params: { ver: 'ranking' } }) : undefined)}
                  onLongPress={() => feature(key)} className="items-center" style={{ width: 96 }}>
                  <PodiumBadge position={p.position} times={p.times} size={72} />
                  <Text className="text-[12px] font-bold mt-2 text-text-light dark:text-text-dark">{p.position}.º lugar</Text>
                  <Text className="text-[11px] text-muted-light dark:text-muted-dark text-center" numberOfLines={1}>{podiumWeekLabel(p.last_week)}</Text>
                  {p.times > 1 && <Text className="text-[11px] font-bold text-aqua-ink dark:text-aqua">{p.times} veces</Text>}
                  {pos > 0 && <OnProfile pos={pos} own={own} />}
                </Press>
              );
            })}
          </View>
        </>
      ) : null}

      {podiumMonth && podiumMonth.length > 0 ? (
        <>
          <Text className="text-[16px] font-bold text-center text-text-light dark:text-text-dark mb-3 mt-2">Ranking mensual</Text>
          <View className="flex-row flex-wrap justify-center mb-5" style={{ gap: 18 }}>
            {podiumMonth.map((p) => {
              const key = `mes:${p.month}`;
              const pos = chosen.indexOf(key) + 1;
              return (
                <Press key={key} accessibilityRole="button" onLongPress={() => feature(key)} className="items-center" style={{ width: 96 }}>
                  <MonthPodiumBadge position={p.position} month={p.month} size={72} />
                  <Text className="text-[12px] font-bold mt-2 text-text-light dark:text-text-dark">{p.position}.º del mes</Text>
                  <Text className="text-[11px] text-muted-light dark:text-muted-dark text-center" style={{ textTransform: 'capitalize' }} numberOfLines={1}>{rutaMonthName(p.month)} {p.month.slice(0, 4)}</Text>
                  {pos > 0 && <OnProfile pos={pos} own={own} />}
                </Press>
              );
            })}
          </View>
        </>
      ) : null}
      {sheet ? <BadgeSheet badge={sheet} own={own} onClose={() => setSheet(null)} /> : null}
      {ordering && data ? <BadgeOrderSheet badges={data} onClose={() => setOrdering(false)} /> : null}
    </ScrollView>
  );
}

// Marca "En tu perfil · 1": en qué lugar sale en la fila del perfil.
function OnProfile({ pos, own }: { pos: number; own: boolean }) {
  return (
    <View style={{ marginTop: 5, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: 'rgba(98,240,182,0.16)', borderWidth: 1, borderColor: 'rgba(98,240,182,0.5)' }}>
      <Text allowFontScaling={false} className="text-[10.5px] font-bold text-aqua-ink dark:text-aqua">{own ? `En tu perfil · ${pos}` : 'En su perfil'}</Text>
    </View>
  );
}
