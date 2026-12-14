import { View, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { ChevronLeft, Gift, IconBubble } from '@/components/icons';
import { DarkHeader } from '@/components/ui/DarkHeader';
import { useTabBarSpace } from '@/components/ui/GlassTabBar';

// Tarjeta de fidelidad: por ahora solo se muestra «Próximamente». No suma sellos ni se puede canjear nada todavía.
export default function TarjetasScreen() {
  const tabSpace = useTabBarSpace();
  return (
    <ScrollView showsVerticalScrollIndicator={false} className="flex-1" contentContainerStyle={{ paddingBottom: tabSpace }}>
      <DarkHeader>
        <View className="flex-row items-center gap-3">
          <Press accessibilityRole="button" accessibilityLabel="Volver" onPress={() => router.back()} hitSlop={8} className="w-8 h-8 rounded-full bg-white/10 items-center justify-center">
            <ChevronLeft size={16} color="#fff" />
          </Press>
          <Text accessibilityRole="header" className="text-white text-[17px] font-bold">Tarjetas de fidelidad</Text>
        </View>
        <Text className="text-auth-muted text-[13px] mt-3 leading-[18px]">
          Cada canje que confirma un comercio suma un sello y con 10 sellos eliges un premio gratis. Muy pronto.
        </Text>
      </DarkHeader>

      <View className="px-5 pt-6 items-center" style={{ gap: 12 }}>
        <IconBubble icon={Gift} tone="gold" size={64} />
        <View className="rounded-full px-4 py-1.5" style={{ backgroundColor: 'rgba(226,179,60,0.18)' }}>
          <Text className="text-[13px] font-extrabold" style={{ color: '#E2B33C' }}>Próximamente</Text>
        </View>
        <Text accessibilityRole="header" className="text-[20px] font-bold text-center text-text-light dark:text-text-dark">Tu tarjeta de fidelidad llega pronto</Text>
        <Text className="text-[14px] text-center text-muted-light dark:text-muted-dark leading-[20px]">
          La habilitaremos muy pronto. Mientras tanto, sigue caminando y conociendo lugares.
        </Text>
      </View>
    </ScrollView>
  );
}
