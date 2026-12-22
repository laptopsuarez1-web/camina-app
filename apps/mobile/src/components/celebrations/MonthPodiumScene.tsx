import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { router } from 'expo-router';
import { Text } from '@/components/ui/Text';
import { Spin3D } from '@/components/ui/Spin3D';
import { BadgeBack } from '@/components/badges/BadgeShowcase';
import { BaifoMascot } from '@/components/ui/BaifoMascot';
import { MonthPodiumBadge } from '@/components/badges/MonthPodiumBadge';
import { PODIUM_EDGE, PODIUM_LOOK } from '@/components/badges/PodiumBadge';
import { type PodiumPos } from '@/hooks/useBadges';
import { rutaMonthName } from '@/hooks/useRuta';
import { buzz } from '@/lib/haptics';
import { Burst, display, EASE, Eyebrow, LinkButton, MainButton, Reveal, Stage, usePalette, useTimeline } from '@/components/challenge/ChallengeCinematics';

// Festejo al ganar la insignia del podio del ranking del mes (1.º, 2.º o 3.º de todo Camina). Mismo estilo que el de subir
// de nivel en un local: la insignia entra con un salto, chispas y confeti de su color. Una sola vez por mes (LevelUpWatcher).
export type MonthPodiumCinematic = { kind: 'month-podium'; position: PodiumPos; month: string };

const SIZE = 132;

export function MonthPodiumScene({ c, onDone }: { c: MonthPodiumCinematic; onDone: () => void }) {
  const p = usePalette();
  const tl = useTimeline(2900);
  const look = PODIUM_LOOK[c.position];
  const mes = rutaMonthName(c.month);
  const pop = useSharedValue(0);
  useEffect(() => {
    if (tl.reduced) { pop.value = 1; buzz.success(); return; }
    buzz.light();
    pop.value = withTiming(1, { duration: 520, easing: EASE });
    tl.at(380, buzz.success);
    tl.onSkip(() => { pop.value = 1; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const badgeStyle = useAnimatedStyle(() => {
    // Salto: crece un poco más que su tamaño y vuelve.
    const v = pop.value;
    const s = v < 0.6 ? 0.4 + (v / 0.6) * 0.75 : 1.15 - ((v - 0.6) / 0.4) * 0.15;
    return { opacity: Math.min(1, v * 2), transform: [{ scale: s }] };
  });
  const at = 380;
  const title = c.position === 1 ? '¡Ganaste el mes!' : '¡Subiste al podio del mes!';
  const sub = c.position === 1
    ? `Nadie en Camina caminó más que tú en ${mes}. Tu insignia mensual ya está en tu perfil.`
    : `Fuiste la ${c.position === 2 ? 'segunda' : 'tercera'} persona que más caminó en ${mes}. Tu insignia mensual ya está en tu perfil.`;
  return (
    <Stage tl={tl} announce={`${title} ${sub}`} confetti={{ at, palette: [look.ring[0], look.ring[1], '#62F0B6', '#FFFFFF'] }}>
      <Reveal tl={tl} delay={0}>
        <Eyebrow color={p.accent}>{`Ranking mensual · ${mes}`}</Eyebrow>
      </Reveal>
      <View style={{ width: SIZE + 120, height: SIZE + 40, alignItems: 'center', justifyContent: 'center', marginTop: 18 }}>
        <Burst tl={tl} delay={at} palette={[look.ring[0], look.ring[1], '#62F0B6']} count={18} radius={120} style={{ left: '50%', top: '45%' }} />
        <Animated.View style={badgeStyle}>
          <Spin3D size={SIZE} shape="hex" edge={PODIUM_EDGE[c.position]} turns={2} rest={-14} drag={false}
            front={<MonthPodiumBadge position={c.position} month={c.month} size={SIZE} label={false} />}
            back={<BadgeBack size={SIZE} s={{ shape: 'hex', ring: look.ring, back: [`${c.position}.º DEL MES`, `${mes} ${c.month.slice(0, 4)}`] }} />} />
        </Animated.View>
        <Reveal tl={tl} delay={at + 150} pop from={0.4} style={{ position: 'absolute', right: 2, bottom: -10, width: 64 }}>
          <BaifoMascot pose="festeja" height={92} />
        </Reveal>
      </View>
      <Reveal tl={tl} delay={at + 250} pop from={0.6} style={{ marginTop: 26 }}>
        <Text style={{ ...display(30), color: p.text, textAlign: 'center' }}>{title}</Text>
      </Reveal>
      <Reveal tl={tl} delay={at + 450}>
        <Text style={{ fontSize: 14.5, color: p.muted, textAlign: 'center', marginTop: 8, lineHeight: 21, maxWidth: 300 }}>{sub}</Text>
      </Reveal>
      <Reveal tl={tl} delay={at + 700} dy={20} style={{ alignSelf: 'stretch', marginTop: 34 }}>
        <MainButton label="Ver mis insignias" onPress={() => { onDone(); router.push('/(tabs)/insignias'); }} />
        <LinkButton label="Seguir" onPress={onDone} color={p.muted} />
      </Reveal>
    </Stage>
  );
}
