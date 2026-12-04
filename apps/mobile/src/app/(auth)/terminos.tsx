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
import { useColorScheme } from 'nativewind';
import { useNavBarPad } from '@/hooks/useNavBarPad';

// Paso obligatorio antes de entrar a la app (ver app/index.tsx: si hay sesión
// y perfil pero falta terms_accepted_at, se redirige aquí). Sin esto, Apple y
// Google rechazan la app en review por no tener un consentimiento explícito
// a Términos y Política de Privacidad.
export default function TerminosScreen() {
  const navPad = useNavBarPad();
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const isDark = useColorScheme().colorScheme === 'dark';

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
    <View className="flex-1 bg-bg-light dark:bg-bg-dark pt-14">
      <Text className="text-xl font-bold px-6 mb-1 text-text-light dark:text-text-dark">
        Términos y Privacidad
      </Text>
      <Text className="text-muted-light dark:text-muted-dark text-[13px] px-6 mb-4">
        Antes de seguir, necesitamos que leas y aceptes esto.
      </Text>

      <ScrollView showsVerticalScrollIndicator={false} className="flex-1 px-6" contentContainerClassName="pb-4">
        <LegalSections />
      </ScrollView>

      <View className="px-6 py-4 border-t border-line-light dark:border-line-dark" style={{ paddingBottom: 16 + navPad }}>
        <Press accessibilityRole="checkbox" accessibilityState={{ checked: accepted }} aria-checked={accepted} hitSlop={{ top: 8, bottom: 8 }} onPress={() => setAccepted((v) => !v)} className="flex-row items-center gap-2.5 mb-4">
          <View
            className="w-5 h-5 rounded-md items-center justify-center"
            style={{ borderWidth: 1.5, borderColor: accepted ? colors.aquaDeep : isDark ? colors.dark.muted : colors.light.muted, backgroundColor: accepted ? colors.aquaDeep : 'transparent' }}
          >
            {accepted && <Check size={13} color="#fff" />}
          </View>
          <Text className="flex-1 text-[12.5px] text-text-light dark:text-text-dark">
            Leí y acepto los Términos de uso y la Política de privacidad de Camina.
          </Text>
        </Press>
        <Press
          accessibilityRole="button"
          accessibilityLabel="Aceptar y continuar"
          accessibilityState={{ busy: loading }}
          onPress={accept}
          disabled={!accepted || loading}
          className="rounded-2xl py-4 items-center"
          style={{ backgroundColor: accepted ? colors.aquaDeep : isDark ? colors.dark.line : colors.light.line }}
        >
          {loading ? (
            <Spinner color="#fff" />
          ) : (
            <Text className="font-bold text-[15px]" style={{ color: accepted ? '#fff' : isDark ? colors.dark.muted : colors.light.muted }}>
              Aceptar y continuar
            </Text>
          )}
        </Press>
      </View>
    </View>
  );
}
