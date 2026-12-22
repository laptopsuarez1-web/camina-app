import { Fragment, useState } from 'react';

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
import { PODIUM_LOOK, PodiumBadge } from '@/components/badges/PodiumBadge';
import { MonthPodiumBadge } from '@/components/badges/MonthPodiumBadge';
import { PIONEER_LOOK, PioneerBadge } from '@/components/badges/PioneerBadge';
import { BadgeShowcase, type Showcase } from '@/components/badges/BadgeShowcase';
import { TreeBadge } from '@/components/badges/TreeBadge';
import { useAuthStore } from '@/store/useAuthStore';
import { chosenKeys, levelLabel, nextLevel, podiumWeekLabel, useSetFeaturedBadge, useUserBadges, MAX_PROFILE_BADGES, type LocalBadgeT } from '@/hooks/useBadges';
import { rutaDone, rutaMonthName, rutaMonthShort, useRuta } from '@/hooks/useRuta';
import { friendlyServerError } from '@/lib/errors';
import { useThemeColors } from '@/theme/useThemeColors';

// Canto de las medallas del podio (claro y oscuro).
const EDGE: Record<1 | 2 | 3, [string, string]> = { 1: ['#E2B33C', '#9C7214'], 2: ['#AEB6C4', '#737C8C'], 3: ['#C9824E', '#8A4F27'] };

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
  const [show, setShow] = useState<Showcase | null>(null);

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

  const total = (data?.pioneer ? 1 : 0) + (data?.tree ? 1 : 0) + (podium?.length ?? 0) + (podiumMonth?.length ?? 0) + routes.length + locals.length;
  const rankingCount = (podium?.length ?? 0) + (podiumMonth?.length ?? 0);
  // Número de la insignia en la fila del perfil (0 = no sale).
  const posOf = (key: string) => chosen.indexOf(key) + 1;
  const longHint = own ? 'Mantén presionado para mostrarla en tu perfil' : undefined;

  // Secciones de insignias: las que ya tienen alguna van arriba y las vacías abajo; Especial (Pionero) siempre al final.
  const sections: { key: string; has: boolean; node: React.ReactNode }[] = [
    { key: 'ranking', has: rankingCount > 0, node: (
    podium || podiumMonth ? (
    <Section title="Ranking" count={rankingCount}
      empty={rankingCount === 0 ? (own ? 'Sube al podio de la semana o del mes para ganar una.' : 'Todavía no tiene insignias del ranking.') : null}>
      {(podiumMonth ?? []).map((p) => {
        const key = `mes:${p.month}`;
        return (
          <Item key={key} onPress={() => setShow({
            title: `${p.position}.º del mes`, sub: `${rutaMonthName(p.month)} ${p.month.slice(0, 4)}`, detail: 'Del ranking global de todo el mes.',
            shape: 'hex', ring: PODIUM_LOOK[p.position].ring, edge: EDGE[p.position], back: [`${p.position}.º DEL MES`, `${rutaMonthName(p.month)} ${p.month.slice(0, 4)}`],
            face: (n) => <MonthPodiumBadge position={p.position} month={p.month} size={n} label={false} />,
          })} onLongPress={() => feature(key)} hint={longHint} pos={posOf(key)} own={own}
            label={`${p.position}.º del mes`} sub={`${rutaMonthName(p.month)} ${p.month.slice(0, 4)}`} capSub>
            <MonthPodiumBadge position={p.position} month={p.month} size={60} />
          </Item>
        );
      })}
      {(podium ?? []).map((p) => {
        const key = `podio:${p.position}`;
        return (
          <Item key={key} onPress={() => setShow({
            title: `${p.position}.º de la semana`, sub: 'Ranking semanal', detail: `Semana del ${podiumWeekLabel(p.last_week)}.${p.times > 1 ? ` La ganaste ${p.times} veces.` : ''}`,
            shape: 'circle', ring: PODIUM_LOOK[p.position].ring, edge: EDGE[p.position], back: [`${p.position}.º SEMANAL`, podiumWeekLabel(p.last_week)],
            face: (n) => <PodiumBadge position={p.position} size={n} label={false} />,
            action: own ? { label: 'Ver el ranking', onPress: () => { setShow(null); router.push({ pathname: '/(tabs)/grupos', params: { ver: 'ranking' } }); } } : undefined,
          })}
            onLongPress={() => feature(key)} hint={longHint} pos={posOf(key)} own={own}
            label={`${p.position}.º semanal`} sub={p.times > 1 ? `${p.times} veces` : podiumWeekLabel(p.last_week)}>
            <PodiumBadge position={p.position} times={p.times} size={60} />
          </Item>
        );
      })}
    </Section>
  ) : null
    ) },
    { key: 'rutas', has: routes.length > 0 || !!current, node: (
    <Section title="Rutas del mes" count={routes.length}
    empty={routes.length === 0 && !current ? (own ? 'Completa una Ruta del mes para ganar tu primera insignia.' : 'Todavía no completó ninguna Ruta.') : null}>
    {current ? (
      <Item onPress={() => router.push({ pathname: '/(tabs)/ruta-mes', params: { m: current.month } })} own={own}
        label="En curso" sub={`${rutaDone(current)} de 3 locales`} accent>
        <RutaRing size={64} done={rutaDone(current)} month={rutaMonthShort(current.month)} glow={false} />
      </Item>
    ) : null}
    {routes.map((r) => {
      const key = `ruta:${r.month}`;
      return (
        <Item key={key} onPress={() => setShow({
            title: `Ruta de ${rutaMonthName(r.month)}`, sub: `Ruta del mes ${r.month.slice(0, 4)}`, detail: 'Recorriste los 3 locales de la Ruta.',
            shape: 'circle', ring: ['#9BFFD8', '#62F0B6'], edge: ['#2FB98A', '#1F7A66'], back: ['RUTA COMPLETA', `${rutaMonthName(r.month)} ${r.month.slice(0, 4)}`],
            // El aro de la Ruta deja aire alrededor: se agranda para que llegue al canto.
            face: (n) => (
              <View style={{ width: n, height: n, borderRadius: n / 2, backgroundColor: '#200A52', alignItems: 'center', justifyContent: 'center' }}>
                <RutaRing size={n * 1.1} done={3} month={rutaMonthShort(r.month)} themeMonth={r.month} glow={false} />
              </View>
            ),
            action: own ? { label: 'Ver mi álbum', onPress: () => { setShow(null); router.push({ pathname: '/(tabs)/ruta-mes', params: { m: r.month } }); } } : undefined,
          })}
          onLongPress={() => feature(key)} hint={longHint} pos={posOf(key)} own={own}
          label={rutaMonthName(r.month)} sub={r.month.slice(0, 4)} capLabel>
          <RutaRing size={64} done={3} month={rutaMonthShort(r.month)} themeMonth={r.month} glow={false} />
        </Item>
      );
    })}
  </Section>
    ) },
    { key: 'locales', has: locals.length > 0, node: (
    <Section title="Locales" count={locals.length}
    empty={locals.length === 0 ? (own ? 'Canjea en un local para ganar tu primera insignia de Visitante.' : 'Todavía no tiene insignias de locales.') : null}>
    {locals.map((l) => {
      const key = `local:${l.business_id}`;
      const next = nextLevel(l.points);
      return (
        <Item key={key} onPress={() => setSheet(l)} onLongPress={() => feature(key)} hint={longHint} pos={posOf(key)} own={own}
          label={l.name} sub={next ? `${l.points} de ${next.target}` : levelLabel(l.level)}>
          <LocalBadge logoUrl={l.logo_url} name={l.name} level={l.level} size={60} />
        </Item>
      );
    })}
  </Section>
    ) },
  ];
  const ordered = [...sections.filter((x) => x.has), ...sections.filter((x) => !x.has)];
  const especial = (
    data?.pioneer ? (
    <Press accessibilityRole="button" accessibilityLabel="Insignia Pionero, desde antes del lanzamiento oficial" accessibilityHint={longHint} onLongPress={() => feature('pionero')}
      onPress={() => setShow({
        title: 'Pionero de Camina', sub: 'Especial', detail: 'Desde antes del lanzamiento oficial. Ya no se puede ganar.',
        shape: 'seal', ring: [PIONEER_LOOK.ring[0], PIONEER_LOOK.ring[1]], edge: ['#3FD69B', '#1F7A66'], back: ['PIONERO', 'Diciembre 2026'],
        face: (n) => <PioneerBadge size={n} label={false} glow={false} />,
      })}>
      <Glass className="rounded-3xl mb-3 flex-row items-center" style={{ paddingVertical: 14, paddingHorizontal: 16, gap: 16, borderColor: 'rgba(98,240,182,0.4)', borderWidth: 1.5 }}>
        <View>
          <PioneerBadge size={64} />
          {posOf('pionero') > 0 ? <ProfileNum n={posOf('pionero')} own={own} /> : null}
        </View>
        <View className="flex-1">
          <Text className="text-[11px] font-extrabold" style={{ color: '#2FB98A', letterSpacing: 1.2 }}>ESPECIAL</Text>
          <Text className="text-[15px] font-extrabold text-text-light dark:text-text-dark">Pionero de Camina</Text>
          <Text className="text-[12.5px] text-muted-light dark:text-muted-dark leading-[18px]">Desde antes del lanzamiento oficial. Ya no se puede ganar.</Text>
        </View>
      </Glass>
    </Press>
  ) : null
  );
  const arbol = data?.tree ? (
    <Press accessibilityRole="button" accessibilityLabel={`Insignia Árbol encendido ${data.tree.year}, con el grupo ${data.tree.group_name}`} accessibilityHint={longHint} onLongPress={() => feature('arbol')}>
      <Glass className="rounded-3xl mb-3 flex-row items-center" style={{ paddingVertical: 14, paddingHorizontal: 16, gap: 16, borderColor: 'rgba(255,209,102,0.45)', borderWidth: 1.5 }}>
        <View>
          <TreeBadge size={64} glow={false} year={data.tree.year} />
          {posOf('arbol') > 0 ? <ProfileNum n={posOf('arbol')} own={own} /> : null}
        </View>
        <View className="flex-1">
          <Text className="text-[11px] font-extrabold" style={{ color: '#E0B341', letterSpacing: 1.2 }}>NAVIDAD {data.tree.year}</Text>
          <Text className="text-[15px] font-extrabold text-text-light dark:text-text-dark">Árbol encendido</Text>
          <Text className="text-[12.5px] text-muted-light dark:text-muted-dark leading-[18px]" numberOfLines={2}>Con {data.tree.group_name}: prendieron la estrella caminando juntos.</Text>
        </View>
      </Glass>
    </Press>
  ) : null;

  return (
    <ScrollView {...PULL_SCROLL} refreshControl={pull} className="flex-1" style={{ flex: 1 }} showsVerticalScrollIndicator={false} alwaysBounceVertical contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: tabSpace + 16 }}>
      <PullBaifo refreshing={pull.props.refreshing} />
      <View className="flex-row items-center mb-2" style={{ gap: 12 }}>
        <Press accessibilityRole="button" accessibilityLabel="Volver" hitSlop={10} onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/perfil'))}
          className="w-10 h-10 rounded-full items-center justify-center bg-purple-light dark:bg-card-dark">
          <ChevronLeft size={20} color={theme.text} />
        </Press>
        <View className="flex-1">
          <Text className="text-[24px] font-extrabold text-text-light dark:text-text-dark">{own ? 'Mis insignias' : 'Insignias'}</Text>
          {data ? <Text className="text-[12.5px] text-muted-light dark:text-muted-dark">{total === 1 ? '1 insignia' : `${total} insignias`}</Text> : null}
        </View>
        {own && data ? (
          <Press accessibilityRole="button" onPress={() => setOrdering(true)} haptic="light" className="rounded-full"
            style={{ paddingHorizontal: 14, paddingVertical: 8, backgroundColor: '#1F7A66' }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>Elegir y ordenar</Text>
          </Press>
        ) : null}
      </View>
      {own ? (
        <Text className="text-[12.5px] text-muted-light dark:text-muted-dark mb-4 leading-5">
          Toca una para ver más. Las que tienen número salen en tu perfil (hasta {MAX_PROFILE_BADGES}).
        </Text>
      ) : <View style={{ height: 12 }} />}

      {ordered.map((x) => <Fragment key={x.key}>{x.node}</Fragment>)}
      {arbol}
      {especial}

      {sheet ? <BadgeSheet badge={sheet} own={own} onClose={() => setSheet(null)} /> : null}
      {show ? <BadgeShowcase s={show} onClose={() => setShow(null)} /> : null}
      {ordering && data ? <BadgeOrderSheet badges={data} onClose={() => setOrdering(false)} /> : null}
    </ScrollView>
  );
}

// Una sección: tarjeta con el título y cuántas tiene, y las insignias en UNA fila que se desliza de costado (así la
// pantalla entera queda corta y cada tipo en su lugar).
function Section({ title, count, empty, children }: { title: string; count: number; empty?: string | null; children?: React.ReactNode }) {
  return (
    <Glass className="rounded-3xl mb-3" style={{ paddingTop: 14, paddingBottom: empty ? 14 : 10 }}>
      <View className="flex-row items-center justify-between" style={{ paddingHorizontal: 16, marginBottom: empty ? 4 : 10 }}>
        <Text className="text-[15px] font-extrabold text-text-light dark:text-text-dark">{title}</Text>
        {count > 0 ? <Text className="text-[12.5px] font-bold text-muted-light dark:text-muted-dark">{count}</Text> : null}
      </View>
      {empty ? (
        <Text className="text-[12.5px] text-muted-light dark:text-muted-dark leading-5" style={{ paddingHorizontal: 16 }}>{empty}</Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, gap: 4 }}>
          {children}
        </ScrollView>
      )}
    </Glass>
  );
}

// Una insignia de la fila: el dibujo, el nombre y una línea chica. Si sale en el perfil, lleva su número arriba.
function Item({ children, label, sub, onPress, onLongPress, hint, pos = 0, own, capLabel, capSub, accent }: {
  children: React.ReactNode; label: string; sub?: string; onPress?: () => void; onLongPress?: () => void; hint?: string;
  pos?: number; own: boolean; capLabel?: boolean; capSub?: boolean; accent?: boolean;
}) {
  return (
    <Press accessibilityRole="button" accessibilityLabel={`${label}${sub ? `, ${sub}` : ''}${pos > 0 ? `, ${own ? 'en tu perfil' : 'en su perfil'}` : ''}`} accessibilityHint={hint}
      onPress={onPress} onLongPress={onLongPress} className="items-center" style={{ width: 92, paddingVertical: 4 }}>
      <View>
        {children}
        {pos > 0 ? <ProfileNum n={pos} own={own} /> : null}
      </View>
      <Text numberOfLines={1} className="text-[12.5px] font-bold mt-2 text-text-light dark:text-text-dark" style={capLabel ? { textTransform: 'capitalize' } : undefined}>{label}</Text>
      {sub ? (
        <Text numberOfLines={1} className="text-[11px] text-muted-light dark:text-muted-dark" style={accent ? { color: '#2FB98A', fontWeight: '700' } : capSub ? { textTransform: 'capitalize' } : undefined}>{sub}</Text>
      ) : null}
    </Press>
  );
}

// Número chico arriba a la izquierda (a la derecha va el ×2 del podio): en qué lugar sale en la fila del perfil.
function ProfileNum({ n, own }: { n: number; own: boolean }) {
  return (
    <View style={{ position: 'absolute', top: -4, left: -8, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: '#62F0B6', borderWidth: 2, borderColor: '#1d1729' }}>
      <Text allowFontScaling={false} style={{ color: '#0E3326', fontWeight: '900', fontSize: 11 }}>{own ? n : '✓'}</Text>
    </View>
  );
}
