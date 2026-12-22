import { View } from 'react-native';
import { router } from 'expo-router';
import Reanimated, { Easing, FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { CrownMark } from '@/components/CrownMark';
import { PersonAvatar } from '@/components/friends/PersonAvatar';
import { plural } from '@/lib/format';
import { colors } from '@/theme/tokens';

export type PodiumPerson = { id: string; name: string; photoUrl: string | null; steps: number; me: boolean };

const HEIGHTS = [92, 66, 48];

// Podio de la semana para el ranking: los tres primeros arriba (el 1.º al medio con la corona), como en los grupos.
export function WeekPodium({ top }: { top: PodiumPerson[] }) {
  const order = [top[1], top[0], top[2]];
  return (
    <LinearGradient
      colors={[colors.purpleDeep, '#1B0F38']}
      style={{ borderRadius: 24, paddingTop: 18, paddingHorizontal: 14, overflow: 'hidden', marginBottom: 12 }}
    >
      <View className="flex-row items-end" style={{ gap: 8 }}>
        {order.map((p, slot) => {
          const rank = slot === 1 ? 0 : slot === 0 ? 1 : 2;
          const size = rank === 0 ? 62 : 50;
          return (
            <Reanimated.View
              // Clave por posición: si el ranking cambia mientras sube la animación, nadie se corre de sitio.
              key={`slot-${slot}`}
              entering={FadeInDown.delay((2 - rank) * 110).duration(420).easing(Easing.out(Easing.cubic))}
              style={{ flex: 1 }}
            >
              <Press
                accessibilityRole="button"
                accessibilityLabel={`Puesto ${rank + 1}: ${p.name}${p.me ? ' (tú)' : ''}, ${p.steps.toLocaleString('es-BO')} ${plural(p.steps, 'paso', 'pasos')}. Ver perfil`}
                onPress={() => router.push({ pathname: '/(tabs)/amigos/[userId]', params: { userId: p.id } })}
                className="items-center"
              >
                {rank === 0 ? <View style={{ marginBottom: 2 }}><CrownMark size={40} /></View> : null}
                <View style={{ borderRadius: 999, borderWidth: 2.5, borderColor: p.me ? colors.mint : 'rgba(255,255,255,0.55)', padding: 2 }}>
                  <PersonAvatar name={p.name} photoUrl={p.photoUrl} size={size} />
                </View>
                <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ color: p.me ? colors.mint : '#fff', fontSize: 13, fontWeight: '700', marginTop: 6 }}>
                  {p.me ? 'Tú' : p.name}
                </Text>
                <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ color: colors.authMuted, fontSize: 12.5, fontVariant: ['tabular-nums'] }}>
                  {p.steps.toLocaleString('es-BO')}
                </Text>
                <LinearGradient
                  colors={rank === 0 ? ['rgba(98,240,182,0.42)', 'rgba(98,240,182,0.1)'] : ['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.04)']}
                  style={{ width: '100%', height: HEIGHTS[rank], marginTop: 8, borderTopLeftRadius: 18, borderTopRightRadius: 18, alignItems: 'center', paddingTop: 8 }}
                >
                  <Text maxFontSizeMultiplier={1.2} style={{ color: '#fff', fontSize: rank === 0 ? 28 : 22, fontWeight: '900' }}>{rank + 1}</Text>
                </LinearGradient>
              </Press>
            </Reanimated.View>
          );
        })}
      </View>
    </LinearGradient>
  );
}
