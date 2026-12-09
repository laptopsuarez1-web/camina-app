import { useRef, useState } from 'react';
import { View, ScrollView, Image, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { Coin } from '@/components/ui/Coin';
import { IllArt, type IllKind } from '@/components/ui/IllustratedIcons';
import { TabGlyph, type TabKind } from '@/components/ui/TabGlyph';
import { BaifoMascot } from '@/components/ui/BaifoMascot';
import { colors } from '@/theme/tokens';
import { DAILY_POINTS_CAP, POINTS_PER_STEP_UNIT } from '@/constants/business-rules';
import { INTRO_SEEN_KEY } from '@/components/onboarding/SetupProgress';

// Bienvenida de quien recién se crea la cuenta (lo primero que ve): 3 pantallas que explican la app. Después sigue el alta
// (Tu perfil → Tu meta → Permisos). Reemplaza a los globitos que salían abajo, sobre la barra.
// Todo respeta el borde seguro: muesca arriba y, abajo, la barra de 3 botones o de gestos de Android y la del iPhone.

const STEPS_UNIT = POINTS_PER_STEP_UNIT.toLocaleString('es-BO');
const TABS: { kind: TabKind; title: string }[] = [
  { kind: 'home', title: 'Inicio' },
  { kind: 'activity', title: 'Actividad' },
  { kind: 'groups', title: 'Comunidad' },
  { kind: 'events', title: 'Eventos' },
  { kind: 'canjes', title: 'Premios' },
];

type Page = { key: string; title: string; text: string; where: TabKind[]; hero: 'ring' | 'earn' | 'friends' };
const PAGES: Page[] = [
  {
    key: 'pasos',
    hero: 'ring',
    title: 'Cada paso cuenta',
    text: `Lleva el teléfono contigo y Camina cuenta tus pasos. Cada ${STEPS_UNIT} pasos ganas 1 Punto, hasta ${DAILY_POINTS_CAP} por día.`,
    where: ['home', 'activity'],
  },
  {
    key: 'premios',
    hero: 'earn',
    title: 'Camina y gana',
    text: 'Cambia tus Puntos por premios en locales de tu ciudad. Búscalos en la lista o en el mapa y canjea en el local.',
    where: ['canjes'],
  },
  {
    key: 'comunidad',
    hero: 'friends',
    title: 'Mejor con amigos',
    text: 'Arma un grupo, pónganse una meta y suban en el ranking. Completa la Ruta del mes y gana insignias.',
    where: ['groups', 'events'],
  },
];
const TOTAL = PAGES.length;

// ---------- Ilustraciones: piezas reales de la app (aro de Inicio, moneda de Puntos, íconos y el Baifo) ----------

function RingHero() {
  return (
    <View style={{ alignItems: 'center' }}>
      <ProgressRing size={220} strokeWidth={22} radius={94} progress={0.64} innerProgress={0.4} innerRadius={72} innerStrokeWidth={6}>
        <View style={{ alignItems: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 42, fontWeight: '900', letterSpacing: -1 }}>6.420</Text>
          <Text style={{ color: colors.authMuted, fontSize: 13, fontWeight: '600', marginTop: -2 }}>pasos hoy</Text>
        </View>
      </ProgressRing>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14, backgroundColor: 'rgba(98,240,182,0.14)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
        <Coin size={18} />
        <Text style={{ color: colors.mint, fontSize: 14, fontWeight: '800' }}>+6 Puntos</Text>
      </View>
    </View>
  );
}

function Bubble({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <View style={{ alignItems: 'center', width: 86 }}>
      <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}>
        {children}
      </View>
      <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700', marginTop: 8, textAlign: 'center' }}>{label}</Text>
    </View>
  );
}

function Arrow() {
  return <Text style={{ color: colors.mint, fontSize: 20, fontWeight: '800', marginTop: 24 }}>›</Text>;
}

function EarnHero() {
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', gap: 2 }}>
        <Bubble label="Caminas">
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 5 }}>
            <Image source={require('@/../assets/pie-izq-mint.png')} accessible={false} resizeMode="contain" style={{ width: 15, height: 32, marginBottom: 6 }} />
            <Image source={require('@/../assets/pie-der-mint.png')} accessible={false} resizeMode="contain" style={{ width: 15, height: 32 }} />
          </View>
        </Bubble>
        <Arrow />
        <Bubble label="Ganas Puntos">
          <Coin size={42} />
        </Bubble>
        <Arrow />
        <Bubble label="Canjeas">
          <IllArt kind="gift" size={46} />
        </Bubble>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 22 }}>
        <Chip kind="store" label="Locales" />
        <Chip kind="gift" label="Premios" />
      </View>
    </View>
  );
}

function Chip({ kind, label }: { kind: IllKind; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 999, paddingLeft: 6, paddingRight: 12, paddingVertical: 5 }}>
      <IllArt kind={kind} size={22} />
      <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

function FriendsHero() {
  return (
    <View style={{ alignItems: 'center' }}>
      <BaifoMascot pose="festeja" height={176} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 14, maxWidth: 320 }}>
        <Chip kind="groups" label="Grupos" />
        <Chip kind="friend" label="Amigos" />
        <Chip kind="events" label="Ruta del mes" />
        <Chip kind="target" label="Insignias" />
      </View>
    </View>
  );
}

// La ilustración se achica sola si el teléfono es bajo (o la letra está agrandada): nunca empuja el texto ni los botones.
function FitHero({ children }: { children: React.ReactNode }) {
  const [box, setBox] = useState(0);
  const [natural, setNatural] = useState(0);
  const scale = box && natural ? Math.min(1, (box - 12) / natural) : 1;
  return (
    <View onLayout={(e) => setBox(e.nativeEvent.layout.height)} style={{ flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <View onLayout={(e) => setNatural(e.nativeEvent.layout.height)} style={{ transform: [{ scale }] }}>
        {children}
      </View>
    </View>
  );
}

// Dónde está cada cosa: la misma barra de abajo de la app, con su pestaña encendida.
function WhereBar({ on }: { on: TabKind[] }) {
  return (
    <View style={{ alignSelf: 'stretch' }} accessible accessibilityLabel={`Lo encuentras en ${TABS.filter((t) => on.includes(t.kind)).map((t) => t.title).join(' y ')}`}>
      <Text style={{ color: colors.authMuted, fontSize: 12, fontWeight: '700', textAlign: 'center', marginBottom: 8, letterSpacing: 0.3 }}>LO ENCUENTRAS EN</Text>
      <View style={{ flexDirection: 'row', padding: 4, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }}>
        {TABS.map((t) => {
          const lit = on.includes(t.kind);
          return (
            <View key={t.kind} style={{ flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 24, backgroundColor: lit ? 'rgba(255,255,255,0.12)' : 'transparent', opacity: lit ? 1 : 0.45 }}>
              <TabGlyph kind={t.kind} focused={lit} color={colors.dark.muted} size={24} />
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={1.1} style={{ fontSize: 10.5, marginTop: 1, color: lit ? colors.mint : colors.dark.muted, fontWeight: lit ? '700' : '500' }}>
                {t.title}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export default function BienvenidaScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(0);
  const [pageHeight, setPageHeight] = useState(0);
  const scroller = useRef<ScrollView>(null);
  const last = page === TOTAL - 1;

  function goTo(i: number) {
    scroller.current?.scrollTo({ x: i * width, animated: true });
    setPage(i);
  }

  // Sigue al alta: Tu perfil → Tu meta → Permisos. La marca evita repetir esta bienvenida si la app se cierra a mitad.
  function start() {
    AsyncStorage.setItem(INTRO_SEEN_KEY, '1').catch(() => {});
    router.replace('/(auth)/perfil');
  }

  return (
    <LinearGradient colors={colors.headerGradient} style={{ flex: 1, paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 12) + 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 20, paddingRight: 12, height: 44 }}>
        <Image source={require('@/../assets/icon.png')} accessibilityLabel="Camina" style={{ width: 36, height: 36, borderRadius: 18 }} />
        {!last ? (
          <Press onPress={start} accessibilityRole="button" accessibilityLabel="Saltar la explicación" hitSlop={10} style={{ padding: 10 }}>
            <Text style={{ color: colors.authMuted, fontSize: 15, fontWeight: '600' }}>Saltar</Text>
          </Press>
        ) : null}
      </View>

      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        onLayout={(e) => setPageHeight(e.nativeEvent.layout.height)}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        style={{ flex: 1 }}
      >
        {PAGES.map((p) => (
          <View key={p.key} style={{ width, height: pageHeight || undefined, paddingHorizontal: 24 }}>
            <FitHero>{p.hero === 'ring' ? <RingHero /> : p.hero === 'earn' ? <EarnHero /> : <FriendsHero />}</FitHero>
            <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={{ color: '#fff', fontSize: 28, fontWeight: '800', letterSpacing: -0.4, textAlign: 'center' }}>
              {p.title}
            </Text>
            <Text maxFontSizeMultiplier={1.3} style={{ color: colors.authMuted, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 8, marginBottom: 20, alignSelf: 'center', maxWidth: 360 }}>
              {p.text}
            </Text>
            <WhereBar on={p.where} />
          </View>
        ))}
      </ScrollView>

      <View style={{ paddingHorizontal: 24, paddingTop: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 16 }} accessible accessibilityLabel={`Pantalla ${page + 1} de ${TOTAL}`}>
          {Array.from({ length: TOTAL }, (_, i) => (
            <View key={i} style={{ height: 7, borderRadius: 99, width: i === page ? 24 : 7, backgroundColor: i === page ? colors.mint : 'rgba(255,255,255,0.2)' }} />
          ))}
        </View>
        <Press
          accessibilityRole="button"
          onPress={() => (last ? start() : goTo(page + 1))}
          style={{ backgroundColor: colors.mint, borderRadius: 16, paddingVertical: 16, alignItems: 'center' }}
        >
          <Text style={{ color: colors.mintDark, fontWeight: '800', fontSize: 16 }}>
            {last ? 'Empezar' : 'Continuar'}
          </Text>
        </Press>
      </View>
    </LinearGradient>
  );
}
