import { useEffect } from 'react';
import { Tabs, Redirect, router } from 'expo-router';
import { Alert, View } from 'react-native';
import { TabGlyph, type TabKind } from '@/components/ui/TabGlyph';
import { useAuthStore } from '@/store/useAuthStore';
import { registerForPushNotificationsAsync, useNotificationTaps } from '@/lib/push-notifications';
import { shareCoarseLocation } from '@/lib/coarse-location';
import { registerDevice } from '@/lib/device';
import { scheduleWrappedReminder } from '@/lib/wrapped-reminder';
import { AmbientBackground } from '@/components/ui/AmbientBackground';
import { GlassTabBar } from '@/components/ui/GlassTabBar';
import { CelebrationHost } from '@/components/CelebrationHost';
import { TabsWarmup } from '@/components/TabsWarmup';
import { LevelUpWatcher } from '@/components/badges/LevelUpWatcher';
import { healOldPhotos } from '@/lib/avatar';
import { useDeviceStatus } from '@/store/useDeviceStatus';
import { BoostActivePill } from '@/components/boost/BoostActivePill';
import { SnowHost } from '@/components/season/Snowfall';

// Un error dentro de las pestañas muestra la pantalla de error sin perder la barra de sesión.
export { ErrorScreen as ErrorBoundary } from '@/components/ErrorScreen';

// Íconos de la barra: el mismo dibujo en todos los teléfonos, y cada uno hace un gesto corto al tocarlo (ver TabGlyph).
// Son componentes fijos (no se crean en cada render) para que la animación no se reinicie.
function glyph(kind: TabKind) {
  return function TabIcon({ color, focused, tick }: { color: import('react-native').ColorValue; focused: boolean; tick?: number }) {
    return <TabGlyph kind={kind} color={color as string} focused={focused} tick={tick} />;
  };
}
const HomeIcon = glyph('home');
const ActivityIcon = glyph('activity');
const GroupsIcon = glyph('groups');
const EventsIcon = glyph('events');
const CanjesIcon = glyph('canjes');

export default function TabsLayout() {
  const { session, initializing, passwordRecovery } = useAuthStore();

  useEffect(() => {
    if (session) {
      // El permiso de avisos se pide apenas se entra (así llega a más gente).
      registerForPushNotificationsAsync();
      shareCoarseLocation();
      scheduleWrappedReminder();
      registerDevice(session.user.id).then((status) => {
        useDeviceStatus.getState().set(status);
        if (status === 'blocked') {
          Alert.alert(
            'Este celular ya tiene otra cuenta',
            'En cada celular solo puede sumar pasos una cuenta de Camina. Con esta cuenta no se sumarán pasos ni Puntos desde este teléfono. Entra con tu cuenta original o escríbenos si crees que es un error.',
          );
        }
      });
    }
  }, [session]);

  // Fotos subidas antes del achicado (pesadas): se achican una vez para que abran rápido en todas las pantallas.
  const profileId = useAuthStore((s) => s.profile?.id);
  useEffect(() => {
    const p = useAuthStore.getState().profile;
    if (!profileId || !p) return;
    const t = setTimeout(() => {
      healOldPhotos(p).then((patch) => {
        const cur = useAuthStore.getState().profile;
        if (patch && cur?.id === p.id) useAuthStore.getState().setProfile({ ...cur, ...patch });
      }).catch(() => {});
    }, 15000);
    return () => clearTimeout(t);
  }, [profileId]);

  // Entró con el link de "olvidé mi contraseña": se abre directo el formulario para elegir la nueva.
  useEffect(() => {
    if (session && passwordRecovery) router.push('/(tabs)/editar-perfil?nueva=1');
  }, [session, passwordRecovery]);

  useNotificationTaps(!!session);

  if (!initializing && !session) return <Redirect href="/(auth)/welcome" />;

  return (
    <View style={{ flex: 1 }}>
    <Tabs
      // Volver atrás regresa a la pantalla anterior (Permisos → Perfil → …), no siempre al Inicio.
      backBehavior="history"
      screenLayout={({ children }) => (
        <View style={{ flex: 1 }}>
          <AmbientBackground />
          {children}
        </View>
      )}
      tabBar={(props) => <GlassTabBar {...(props as unknown as React.ComponentProps<typeof GlassTabBar>)} />}
      screenOptions={{
        headerShown: false,
        // Una pestaña se funde con la otra en vez de cortar de golpe.
        animation: 'fade',
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Inicio', tabBarIcon: HomeIcon }} />
      <Tabs.Screen name="actividad" options={{ title: 'Actividad', tabBarIcon: ActivityIcon }} />
      <Tabs.Screen name="grupos" options={{ title: 'Comunidad', tabBarIcon: GroupsIcon }} />
      <Tabs.Screen name="eventos" options={{ title: 'Eventos', tabBarIcon: EventsIcon }} />
      <Tabs.Screen name="canjes" options={{ title: 'Premios', tabBarIcon: CanjesIcon }} />
      {/* perfil se abre desde el avatar en el header, no es un tab de abajo. Y
          grupos/[groupId] es la pantalla de detalle de un grupo, no un tab propio.
          Sin declararlos aquí, Expo Router los agrega solo al tab bar (bug real
          que se veía como "Grupos" duplicado y "perfil" suelto al final). */}
      <Tabs.Screen name="perfil" options={{ href: null }} />
      <Tabs.Screen name="puntos" options={{ href: null }} />
      <Tabs.Screen name="tarjetas" options={{ href: null }} />
      <Tabs.Screen name="mis-canjes" options={{ href: null }} />
      <Tabs.Screen name="notificaciones" options={{ href: null }} />
      <Tabs.Screen name="grupos/[groupId]" options={{ href: null, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="editar-perfil" options={{ href: null, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="grupos/reto" options={{ href: null, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="grupos/nuevo-desafio" options={{ href: null, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="grupos/nuevo" options={{ href: null, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="grupos/nuevo-meta" options={{ href: null, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="grupos/agregar" options={{ href: null, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="ranking" options={{ href: null }} />
      <Tabs.Screen name="ruta" options={{ href: null, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="ruta-mes" options={{ href: null, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="insignias" options={{ href: null }} />
      <Tabs.Screen name="amigos/index" options={{ href: null }} />
      <Tabs.Screen name="amigos/[userId]" options={{ href: null, tabBarStyle: { display: 'none' } }} />
    </Tabs>
    {session ? <BoostActivePill /> : null}
    <SnowHost />
    <CelebrationHost />
    <TabsWarmup />
    <LevelUpWatcher />
    </View>
  );
}
