import { LogoLoader } from '@/components/ui/LogoLoader';
import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuthStore } from '@/store/useAuthStore';
import { ProfileRetry } from '@/components/ProfileRetry';

// Sin sesión se va directo a entrar o crear la cuenta. (La presentación de 4 pantallas de antes se sacó: repetía lo
// mismo que la bienvenida que se ve al crear la cuenta.) Alta: Tu perfil → Tu meta → Bienvenida con permisos.
export default function Index() {
  const { session, profile, profileError, initializing } = useAuthStore();

  if (initializing) {
    return (
      <View className="flex-1 items-center justify-center bg-bg-light dark:bg-bg-dark">
        <LogoLoader />
      </View>
    );
  }

  if (!session) return <Redirect href="/(auth)/welcome" />;
  // No pudimos leer el perfil (no es lo mismo que "no existe"): reintentar en vez de mandar al alta.
  if (!profile && profileError) return <ProfileRetry />;
  if (!profile || !profile.full_name.trim()) return <Redirect href="/(auth)/perfil" />;
  // Cuentas viejas que nunca aceptaron los Términos (las nuevas los aceptan en Tu perfil).
  if (!profile.terms_accepted_at) return <Redirect href="/(auth)/terminos" />;
  return <Redirect href="/(tabs)" />;
}
