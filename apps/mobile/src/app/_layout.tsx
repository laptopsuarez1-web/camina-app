import '@/theme/global.css';
import '@/lib/app-alert';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { Stack, ThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import * as SystemUI from 'expo-system-ui';
import * as SplashScreen from 'expo-splash-screen';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { useColorScheme as useNativewindColorScheme } from 'nativewind';
import { useAuthStore, initAuthListener } from '@/store/useAuthStore';
import { startAuthLinkListener } from '@/lib/auth-links';
import { queryClient } from '@/lib/query-client';
import { Sentry, setMonitoringUser } from '@/lib/monitoring';
import { ForceUpdateGate } from '@/components/ForceUpdateGate';
import { AppAlertHost } from '@/components/AppAlertHost';
import { PhotoCropHost } from '@/components/PhotoCropHost';
import { OfflineBanner } from '@/components/OfflineBanner';
import { watchConnection } from '@/lib/connection';
import { useNotificationPrefs } from '@/store/useNotificationPrefs';
import { useGlassStore } from '@/store/useGlassStore';
import { setBrandFontsReady, useBrandFonts } from '@/theme/fonts';
import { useScreenTracking } from '@/hooks/useScreenTracking';
import { applyUpdateOnFirstLaunch, watchUpdatesOnResume } from '@/lib/first-launch-update';
import { colors } from '@/theme/tokens';

// Si una pantalla falla al dibujarse, sale la pantalla de error de Camina (con el Baifo) en vez de cerrarse la app.
export { ErrorScreen as ErrorBoundary } from '@/components/ErrorScreen';

// El splash se queda hasta que carga la tipografía de marca (o pasan 4 s: sin la fuente la app igual abre, con la del sistema).
SplashScreen.preventAutoHideAsync().catch(() => {});
const FONT_TIMEOUT_MS = 4000;

// Último modo oscuro conocido ('1' / '0'), para pintar bien desde el primer cuadro sin esperar al perfil.
const DARK_MODE_KEY = 'camina_dark_mode';

// Fondo de la vista raíz (lo que se ve si por un instante no hay nada dibujado, por ejemplo al reiniciar tras una actualización):
// el mismo morado del splash, nunca el blanco del sistema.
const SPLASH_BG = '#200a52';
SystemUI.setBackgroundColorAsync(SPLASH_BG).catch(() => {});

// Fondo de la navegación: sin esto, entre una pantalla y otra (o mientras la siguiente se dibuja) se veía el gris claro
// por defecto (#F2F2F2), que en la app es una "pantalla en blanco".
const NAV_DARK = { ...DarkTheme, colors: { ...DarkTheme.colors, background: colors.dark.bg, card: colors.dark.bg } };
const NAV_LIGHT = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.light.bg, card: colors.light.bg } };

function RootLayout() {
  const [fontsLoaded, fontsError] = useBrandFonts();
  const [fontsGaveUp, setFontsGaveUp] = useState(false);
  // Se marca antes de pintar el primer Text, para que ninguno salga con la fuente del sistema.
  setBrandFontsReady(fontsLoaded);
  const fontsSettled = fontsLoaded || !!fontsError || fontsGaveUp;
  const { colorScheme, setColorScheme } = useNativewindColorScheme();
  const profile = useAuthStore((s) => s.profile);
  const darkMode = profile ? profile.dark_mode : null;
  const signedOut = useAuthStore((s) => !s.initializing && !s.session);
  // Medición de uso: qué pantallas se abren (sin ubicación ni datos personales; ver lib/analytics).
  useScreenTracking();

  useEffect(() => {
    const t = setTimeout(() => setFontsGaveUp(true), FONT_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (fontsSettled) SplashScreen.hideAsync().catch(() => {});
  }, [fontsSettled]);

  useEffect(() => {
    applyUpdateOnFirstLaunch();
    initAuthListener();
    startAuthLinkListener();
    useGlassStore.getState().hydrate();
    useNotificationPrefs.getState().hydrate();
    // En web el documento sale con lang="en"; la app está en español.
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.documentElement.lang = 'es';
  }, []);

  useEffect(() => watchConnection(queryClient), []);
  useEffect(() => watchUpdatesOnResume(), []);

  useEffect(() => {
    setMonitoringUser(profile?.id ?? null);
  }, [profile?.id]);

  // Mientras no cargó el perfil se usa el último modo guardado (o el del sistema); no se fuerza 'light'.
  useEffect(() => {
    AsyncStorage.getItem(DARK_MODE_KEY)
      .then((v) => {
        if (v && useAuthStore.getState().initializing) setColorScheme(v === '1' ? 'dark' : 'light');
      })
      .catch(() => {});
  }, [setColorScheme]);

  useEffect(() => {
    if (darkMode === null) return;
    setColorScheme(darkMode ? 'dark' : 'light');
    AsyncStorage.setItem(DARK_MODE_KEY, darkMode ? '1' : '0').catch(() => {});
  }, [darkMode, setColorScheme]);

  // Al cerrar sesión se borra el modo guardado y se vuelve al del sistema.
  useEffect(() => {
    if (!signedOut) return;
    AsyncStorage.removeItem(DARK_MODE_KEY).catch(() => {});
    setColorScheme('system');
  }, [signedOut, setColorScheme]);

  if (!fontsSettled) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider value={colorScheme === 'dark' ? NAV_DARK : NAV_LIGHT}>
            <ForceUpdateGate>
              <Stack screenOptions={{ headerShown: false }}>
                {/* De la carga a Inicio (o a entrar) la pantalla se funde, en vez de deslizarse sobre un fondo vacío. */}
                <Stack.Screen name="index" options={{ animation: 'none' }} />
                <Stack.Screen name="(tabs)" options={{ animation: 'fade', animationDuration: 260 }} />
                <Stack.Screen name="(auth)" options={{ animation: 'fade', animationDuration: 260 }} />
              </Stack>
            </ForceUpdateGate>
          </ThemeProvider>
          <OfflineBanner />
          <PhotoCropHost />
          <AppAlertHost />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default Sentry.wrap(RootLayout);
