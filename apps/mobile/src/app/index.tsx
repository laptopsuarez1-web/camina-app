import { useEffect, useState } from 'react';
import { LogoLoader } from '@/components/ui/LogoLoader';
import { View } from 'react-native';
import { Redirect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '@/store/useAuthStore';
import { ProfileRetry } from '@/components/ProfileRetry';
import { useCityClosed } from '@/hooks/useCityClosed';
import { INTRO_SEEN_KEY } from '@/components/onboarding/SetupProgress';

// Sin sesión se va directo a entrar o crear la cuenta. (La presentación de 4 pantallas de antes de entrar se sacó.)
// Cuenta nueva: Bienvenida → Tu perfil → Tu meta → Permisos → Inicio.
export default function Index() {
  const { session, profile, profileError, initializing } = useAuthStore();
  const cityClosed = useCityClosed();
  const [introSeen, setIntroSeen] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(INTRO_SEEN_KEY)
      .then((v) => setIntroSeen(v === '1'))
      // Si no se puede leer, se sigue de largo (a Tu perfil) en vez de dejar la carga para siempre.
      .catch(() => setIntroSeen(true));
  }, []);

  if (initializing || introSeen === null) {
    return (
      <View className="flex-1 items-center justify-center bg-bg-light dark:bg-bg-dark">
        <LogoLoader />
      </View>
    );
  }

  if (!session) return <Redirect href="/(auth)/welcome" />;
  // No pudimos leer el perfil (no es lo mismo que "no existe"): reintentar en vez de mandar al alta.
  if (!profile && profileError) return <ProfileRetry />;
  if (!profile || !profile.full_name.trim()) return <Redirect href={introSeen ? '/(auth)/perfil' : '/(auth)/bienvenida'} />;
  // Cuentas viejas que nunca aceptaron los Términos (las nuevas los aceptan en Tu perfil).
  if (!profile.terms_accepted_at) return <Redirect href="/(auth)/terminos" />;
  if (cityClosed) return <Redirect href="/(auth)/proximamente" />;
  return <Redirect href="/(tabs)" />;
}
