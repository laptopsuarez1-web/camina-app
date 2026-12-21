import { useEffect, useState } from 'react';
import { LogoLoader } from '@/components/ui/LogoLoader';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Redirect, type Href } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore, retryBoot } from '@/store/useAuthStore';
import { EmptyState } from '@/components/ui/EmptyState';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { colors } from '@/theme/tokens';
import { ProfileRetry } from '@/components/ProfileRetry';
import { INTRO_SEEN_KEY } from '@/components/onboarding/SetupProgress';
import { useHomeReady } from '@/components/home/useHomeReady';

// Si la carga pasa de este tiempo (sin internet, red que no contesta, almacén del teléfono colgado), en vez de seguir
// con la ruedita para siempre se avisa y se ofrece Reintentar. La pantalla nunca queda en blanco.
const SLOW_LOAD_MS = 12000;
// Igual a backgroundColor del splash en app.json.
const SPLASH_BG = '#200a52';

function SlowLoad() {
  const [retrying, setRetrying] = useState(false);
  async function retry() {
    if (retrying) return;
    setRetrying(true);
    try {
      await retryBoot();
    } finally {
      setRetrying(false);
    }
  }
  return (
    <View className="flex-1 justify-center bg-bg-light dark:bg-bg-dark px-6">
      <EmptyState mascot="confundido" title="Camina está tardando en abrir" text="Revisa tu conexión a internet e intenta de nuevo." />
      <Press
        accessibilityRole="button"
        accessibilityLabel="Reintentar"
        accessibilityState={{ busy: retrying }}
        onPress={retry}
        disabled={retrying}
        style={{ marginTop: 16, backgroundColor: colors.aquaDeep, borderRadius: 14, paddingVertical: 13, alignItems: 'center', opacity: retrying ? 0.7 : 1 }}
      >
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 14.5 }}>{retrying ? 'Intentando…' : 'Reintentar'}</Text>
      </Press>
    </View>
  );
}

// Sin sesión se va directo a entrar o crear la cuenta. (La presentación de 4 pantallas de antes de entrar se sacó.)
// Cuenta nueva: Bienvenida → Tu perfil → Tu meta → Permisos → Inicio.
export default function Index() {
  const { session, profile, profileError, initializing } = useAuthStore();
  const [introSeen, setIntroSeen] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(INTRO_SEEN_KEY)
      .then((v) => setIntroSeen(v === '1'))
      // Si no se puede leer, se sigue de largo (a Tu perfil) en vez de dejar la carga para siempre.
      .catch(() => setIntroSeen(true));
  }, []);

  // Cuenta el tiempo que lleva la carga; al terminar se apaga.
  const loading = initializing || introSeen === null;
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!loading) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- se apaga el aviso al terminar la carga (no es un bucle)
      setSlow(false);
      return;
    }
    const t = setTimeout(() => setSlow(true), SLOW_LOAD_MS);
    return () => clearTimeout(t);
  }, [loading]);

  if (loading && slow) return <SlowLoad />;
  if (loading) return <Loading />;

  // Al redirigir, la carga sigue a la vista hasta que la pantalla siguiente aparece (fundida encima):
  // antes esta pantalla quedaba vacía y se veía un instante en blanco entre la carga e Inicio.
  if (!session) return <Loading to="/(auth)/welcome" />;
  // No pudimos leer el perfil (no es lo mismo que "no existe"): reintentar en vez de mandar al alta.
  if (!profile && profileError) return <ProfileRetry />;
  if (!profile || !profile.full_name.trim()) return <Loading to={introSeen ? '/(auth)/perfil' : '/(auth)/bienvenida'} />;
  // Cuentas viejas que nunca aceptaron los Términos (las nuevas los aceptan en Tu perfil).
  if (!profile.terms_accepted_at) return <Loading to="/(auth)/terminos" />;
  return <Loading to="/(tabs)" waitHome />;
}

// Antes de pasar a Inicio se esperan sus datos con el logo a la vista (máximo unos segundos), así Inicio aparece entero.
function HomeRedirect() {
  const ready = useHomeReady();
  return ready ? <Redirect href="/(tabs)" /> : null;
}

// Mismo morado que el splash del teléfono: del splash a la carga no hay salto de color ni blanco, y el logo aparece suave.
function Loading({ to, waitHome }: { to?: Href; waitHome?: boolean }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: SPLASH_BG }}>
      <Animated.View entering={FadeIn.duration(300)}>
        <LogoLoader onDark />
      </Animated.View>
      {waitHome ? <HomeRedirect /> : to ? <Redirect href={to} /> : null}
    </View>
  );
}
