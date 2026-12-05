import { useCallback, useEffect, useRef, useState } from 'react';
import { View, ScrollView, Image, Linking, Platform, AppState, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import { Pedometer } from 'expo-sensors';
import { isHealthDataAvailable, getRequestStatusForAuthorization, requestAuthorization as requestHealthKitAuthorization } from '@kingstinct/react-native-healthkit';
import { openHealthConnectSettings } from 'react-native-health-connect';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { Coin } from '@/components/ui/Coin';
import { IllArt, type IllKind } from '@/components/ui/IllustratedIcons';
import { TabGlyph, type TabKind } from '@/components/ui/TabGlyph';
import { BaifoMascot } from '@/components/ui/BaifoMascot';
import { Check } from '@/components/icons';
import { colors } from '@/theme/tokens';
import { DAILY_POINTS_CAP, POINTS_PER_STEP_UNIT } from '@/constants/business-rules';
import { registerForPushNotificationsAsync, skipAutoPushPrompt } from '@/lib/push-notifications';
import { oneAtATime } from '@/lib/permission-queue';
import { probeAndroidSetup, requestStepsPermission } from '@/lib/android-steps-probe';
import { requestSensorPermission, sensorStatus } from '@/lib/sensor-steps';
import { useNotificationPrefs } from '@/store/useNotificationPrefs';
import { useAuthStore } from '@/store/useAuthStore';
import { supabase } from '@/lib/supabase';
import { SetupProgress } from '@/components/onboarding/SetupProgress';
import { GOOGLE_FIT_PACKAGE, HEALTH_CONNECT_PACKAGE } from '@/lib/android-steps-setup';

// Bienvenida de quien recién se crea la cuenta (después de elegir la meta): 3 pantallas que explican la app y una última
// para activar los permisos, de a uno y con un botón. Reemplaza a los globitos que salían abajo, sobre la barra.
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
const TOTAL = PAGES.length + 1; // + permisos

type Perm = 'granted' | 'ask' | 'settings' | 'checking';

function openStore(id: string) {
  Linking.openURL(`market://details?id=${id}`).catch(() => Linking.openURL(`https://play.google.com/store/apps/details?id=${id}`));
}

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

// ---------- Permisos ----------

async function stepsPerm(): Promise<Perm> {
  if (Platform.OS === 'ios') {
    if (!isHealthDataAvailable()) {
      const p = await Pedometer.getPermissionsAsync();
      return p.granted ? 'granted' : p.canAskAgain ? 'ask' : 'settings';
    }
    // iPhone no dice si se negó Salud; solo si ya se preguntó. Si ya se preguntó, se da por listo (se cambia en Salud).
    const status = await getRequestStatusForAuthorization({ toRead: ['HKQuantityTypeIdentifierStepCount'] });
    return status === 1 ? 'ask' : 'granted';
  }
  if (Platform.OS === 'android') {
    const [setup, sensor] = await Promise.all([probeAndroidSetup(), sensorStatus()]);
    if (setup === 'active' || sensor === 'active') return 'granted';
    return 'ask';
  }
  return 'ask';
}

async function pushPerm(): Promise<Perm> {
  if (Platform.OS === 'web') return 'ask';
  const p = await Notifications.getPermissionsAsync();
  if (p.status === 'granted') return 'granted';
  return p.status === 'denied' && !p.canAskAgain ? 'settings' : 'ask';
}

function PermRow({ icon, title, text, state, onPress }: { icon: IllKind; title: string; text: string; state: Perm; onPress: () => void }) {
  const done = state === 'granted';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: done ? 'rgba(98,240,182,0.45)' : 'rgba(255,255,255,0.1)' }}>
      <IllArt kind={icon} size={40} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>{title}</Text>
        <Text style={{ color: colors.authMuted, fontSize: 13, lineHeight: 18, marginTop: 2 }}>{text}</Text>
      </View>
      {done ? (
        <View accessible accessibilityLabel={`${title}: activado`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' }}>
            <Check size={13} color={colors.mintDark} />
          </View>
          <Text style={{ color: colors.mint, fontSize: 13, fontWeight: '800' }}>Listo</Text>
        </View>
      ) : (
        <Press
          accessibilityRole="button"
          accessibilityLabel={`Activar ${title}`}
          disabled={state === 'checking'}
          onPress={onPress}
          hitSlop={8}
          style={{ backgroundColor: colors.mint, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9, opacity: state === 'checking' ? 0.5 : 1 }}
        >
          <Text style={{ color: colors.mintDark, fontSize: 14, fontWeight: '800' }}>{state === 'settings' ? 'Ajustes' : 'Activar'}</Text>
        </Press>
      )}
    </View>
  );
}

export default function BienvenidaScreen() {
  const { group } = useLocalSearchParams<{ group?: string }>();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(0);
  const [pageHeight, setPageHeight] = useState(0);
  const scroller = useRef<ScrollView>(null);
  const [steps, setSteps] = useState<Perm>('checking');
  const [push, setPush] = useState<Perm>('checking');
  const permsPage = page === TOTAL - 1;

  const refresh = useCallback(async () => {
    setSteps(await stepsPerm().catch((): Perm => 'ask'));
    setPush(await pushPerm().catch((): Perm => 'ask'));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    // Al volver de Ajustes o de Health Connect se vuelve a mirar.
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  function goTo(i: number) {
    scroller.current?.scrollTo({ x: i * width, animated: true });
    setPage(i);
  }

  function enter() {
    // Ya vio el botón de Avisos aquí: al entrar no le salta otra vez la ventana del sistema (la tarjeta de Inicio queda).
    skipAutoPushPrompt();
    router.replace(group ? { pathname: '/(tabs)/grupos/[groupId]', params: { groupId: group } } : '/(tabs)');
  }

  async function activateSteps() {
    setSteps('checking');
    try {
      if (Platform.OS === 'ios') {
        if (isHealthDataAvailable()) await oneAtATime(() => requestHealthKitAuthorization({ toRead: ['HKQuantityTypeIdentifierStepCount'] }));
        else if ((await Pedometer.getPermissionsAsync()).canAskAgain) await oneAtATime(() => Pedometer.requestPermissionsAsync());
        else Linking.openSettings();
      } else if (Platform.OS === 'android') {
        // Con el contador del teléfono alcanza el permiso de «Actividad física»; si el teléfono no lo tiene, Health Connect.
        // (Antes había además una pantalla aparte de Health Connect que pedía otro permiso: ahora todo pasa por este botón.)
        if ((await sensorStatus()) === 'needs-permission') {
          if ((await requestSensorPermission()) === 'blocked') Linking.openSettings();
        } else {
          const setup = await probeAndroidSetup();
          if (setup === 'needs-system') openStore(HEALTH_CONNECT_PACKAGE);
          else if (setup === 'needs-source') openStore(GOOGLE_FIT_PACKAGE);
          else if (!(await requestStepsPermission().catch(() => false))) openHealthConnectSettings();
        }
      }
    } catch {
      // Se vuelve a mirar abajo: el botón queda para intentar otra vez.
    }
    await refresh();
  }

  async function activatePush() {
    if (push === 'settings') {
      Linking.openSettings();
      return;
    }
    setPush('checking');
    try {
      await registerForPushNotificationsAsync({ userInitiated: true });
      if ((await Notifications.getPermissionsAsync()).status === 'granted') {
        // Como en Perfil: al aceptar, los avisos arrancan activos (después cada uno se puede apagar).
        useNotificationPrefs.getState().set('aliento', true);
        useNotificationPrefs.getState().set('racha', true);
        const id = useAuthStore.getState().profile?.id;
        if (id) await supabase.from('profiles').update({ push_servicio: true }).eq('id', id);
      }
    } catch {
      // se vuelve a mirar abajo
    }
    await refresh();
  }

  return (
    <LinearGradient colors={colors.headerGradient} style={{ flex: 1, paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 12) + 14 }}>
      <View style={{ paddingLeft: 24, paddingRight: 12 }}>
        <SetupProgress
          step={2}
          fill={(page + 1) / TOTAL}
          right={
            !permsPage ? (
              <Press onPress={() => goTo(TOTAL - 1)} accessibilityRole="button" accessibilityLabel="Saltar la explicación" hitSlop={10} style={{ padding: 10 }}>
                <Text style={{ color: colors.authMuted, fontSize: 15, fontWeight: '600' }}>Saltar</Text>
              </Press>
            ) : (
              <View style={{ width: 12 }} />
            )
          }
        />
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

        <View style={{ width, height: pageHeight || undefined, paddingHorizontal: 24 }}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 8 }}>
            <View style={{ alignItems: 'center', marginBottom: height < 720 ? 10 : 18 }}>
              <BaifoMascot pose="camina" height={height < 720 ? 76 : 120} />
            </View>
            <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={{ color: '#fff', fontSize: 28, fontWeight: '800', letterSpacing: -0.4, textAlign: 'center' }}>
              Último paso
            </Text>
            <Text maxFontSizeMultiplier={1.3} style={{ color: colors.authMuted, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 8, marginBottom: 22 }}>
              Activa estos dos permisos para que Camina cuente tus pasos y te avise. Puedes cambiarlos cuando quieras en Perfil.
            </Text>
            <View style={{ gap: 10 }}>
              <PermRow
                icon="activity"
                title="Tus pasos"
                text={Platform.OS === 'ios' ? 'Camina lee tus pasos de Salud para darte Puntos.' : 'Permiso de actividad física para contar tus pasos.'}
                state={steps}
                onPress={activateSteps}
              />
              <PermRow icon="bell" title="Avisos" text="Tu racha, premios nuevos y tu grupo. Máximo 2 por día." state={push} onPress={activatePush} />
            </View>
          </ScrollView>
        </View>
      </ScrollView>

      <View style={{ paddingHorizontal: 24, paddingTop: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 16 }} accessible accessibilityLabel={`Pantalla ${page + 1} de ${TOTAL}`}>
          {Array.from({ length: TOTAL }, (_, i) => (
            <View key={i} style={{ height: 7, borderRadius: 99, width: i === page ? 24 : 7, backgroundColor: i === page ? colors.mint : 'rgba(255,255,255,0.2)' }} />
          ))}
        </View>
        <Press
          accessibilityRole="button"
          onPress={() => (permsPage ? enter() : goTo(page + 1))}
          style={{ backgroundColor: colors.mint, borderRadius: 16, paddingVertical: 16, alignItems: 'center' }}
        >
          <Text style={{ color: colors.mintDark, fontWeight: '800', fontSize: 16 }}>
            {permsPage ? 'Entrar a Camina' : 'Continuar'}
          </Text>
        </Press>
      </View>
    </LinearGradient>
  );
}
