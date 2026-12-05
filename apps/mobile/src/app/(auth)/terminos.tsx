import { useState } from 'react';
import { Spinner } from '@/components/ui/Spinner';
import { View, ScrollView, Alert } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { router } from 'expo-router';
import { Check } from '@/components/icons';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/useAuthStore';
import { consumePendingDeepLinks } from '@/lib/deep-links';
import { friendlyError } from '@/lib/errors';
import { LegalSections } from '@/components/LegalSections';
import { colors } from '@/theme/tokens';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Solo para cuentas viejas que nunca aceptaron (las nuevas aceptan en Tu perfil, con una casilla).
// Paso obligatorio antes de entrar a la app (ver app/index.tsx: si hay sesión
// y perfil pero falta terms_accepted_at, se redirige aquí). Sin esto, Apple y
// Google rechazan la app en review por no tener un consentimiento explícito
// a Términos y Política de Privacidad.
export default function TerminosScreen() {
  const insets = useSafeAreaInsets();
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function accept() {
    // Usuario de la sesión guardada en el teléfono (getUser() llama al servidor y falla sin red).
    const userId = useAuthStore.getState().session?.user.id;
    if (!userId) {
      Alert.alert('Tu sesión venció', 'Vuelve a iniciar sesión para continuar.');
      router.replace('/(auth)/welcome');
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ terms_accepted_at: new Date().toISOString() })
        .eq('id', userId);
      if (error) throw error;
      await useAuthStore.getState().refreshProfile();
      const { joinedGroupId } = await consumePendingDeepLinks();
      // Primera vez: elegir la meta de pasos (de ahí sigue a Health Connect en Android o a la app).
      router.replace({ pathname: '/(auth)/meta', params: joinedGroupId ? { group: joinedGroupId } : {} });
    } catch (e) {
      Alert.alert('Algo salió mal', friendlyError(e, 'Intenta de nuevo.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <LinearGradient colors={colors.headerGradient} style={{ flex: 1, paddingTop: insets.top + 16 }}>
      <Text accessibilityRole="header" style={{ color: '#fff', fontSize: 24, fontWeight: '800', paddingHorizontal: 24, marginBottom: 4 }}>
        Términos y Privacidad
      </Text>
      <Text style={{ color: colors.authMuted, fontSize: 13.5, paddingHorizontal: 24, marginBottom: 14 }}>
        Actualizamos esto. Léelo y acéptalo para seguir.
      </Text>

      {/* La caja sigue el tema de la app porque el texto legal también (se lee igual en claro y oscuro). */}
      <View className="bg-bg-light dark:bg-bg-dark" style={{ flex: 1, marginHorizontal: 16, borderRadius: 20, overflow: 'hidden' }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 18 }}>
          <LegalSections />
        </ScrollView>
      </View>

      <View style={{ paddingHorizontal: 24, paddingTop: 14, paddingBottom: Math.max(insets.bottom, 12) + 14 }}>
        <Press accessibilityRole="checkbox" accessibilityState={{ checked: accepted }} aria-checked={accepted} hitSlop={{ top: 8, bottom: 8 }} onPress={() => setAccepted((v) => !v)} className="flex-row items-center gap-2.5 mb-4">
          <View style={{ width: 22, height: 22, borderRadius: 7, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: accepted ? colors.mint : colors.authMuted, backgroundColor: accepted ? colors.mint : 'transparent' }}>
            {accepted && <Check size={14} color={colors.mintDark} />}
          </View>
          <Text style={{ flex: 1, color: '#fff', fontSize: 13, lineHeight: 18 }}>Leí y acepto los Términos de uso y la Política de privacidad de Camina.</Text>
        </Press>
        <Press
          accessibilityRole="button"
          accessibilityLabel="Aceptar y continuar"
          accessibilityState={{ busy: loading }}
          onPress={accept}
          disabled={!accepted || loading}
          style={{ borderRadius: 16, paddingVertical: 16, alignItems: 'center', backgroundColor: accepted ? colors.mint : 'rgba(255,255,255,0.1)' }}
        >
          {loading ? (
            <Spinner color={colors.mintDark} />
          ) : (
            <Text style={{ fontWeight: '800', fontSize: 16, color: accepted ? colors.mintDark : colors.authMuted }}>Aceptar y continuar</Text>
          )}
        </Press>
      </View>
    </LinearGradient>
  );
}
