import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useColorScheme } from 'nativewind';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { colors } from '@/theme/tokens';

// Solapas de arriba de una pantalla (Eventos, Comunidad): la misma pastilla en todas.
// `dot` marca que en esa solapa hay algo pendiente (por ejemplo, solicitudes de amistad).
export function Segmented<K extends string>({ options, value, onChange }: {
  options: readonly { key: K; label: string; dot?: boolean; a11yLabel?: string }[];
  value: K;
  onChange: (key: K) => void;
}) {
  const dark = useColorScheme().colorScheme === 'dark';
  // La pastilla es una sola y se desliza de una solapa a otra.
  const reduced = useReducedMotion();
  const [w, setW] = useState(0);
  const item = w > 0 ? (w - 10 - 4 * (options.length - 1)) / options.length : 0;
  const index = Math.max(0, options.findIndex((o) => o.key === value));
  const x = useSharedValue(0);
  const [placed, setPlaced] = useState(false);
  useEffect(() => {
    if (!item) return;
    const to = index * (item + 4);
    x.set(placed && !reduced ? withSpring(to, { damping: 26, stiffness: 260 }) : to);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- la primera vez se ubica sin animar
    setPlaced(true);
  }, [index, item, placed, reduced, x]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityRole="tablist" className="flex-row rounded-full p-1 mb-4 bg-purple-light dark:bg-card-dark border border-line-light dark:border-line-dark" style={{ gap: 4 }}>
      {item > 0 ? <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 4, top: 4, bottom: 4, width: item, borderRadius: 999, backgroundColor: dark ? '#62F0B6' : '#5B31A3' }, pill]} /> : null}
      {options.map((o) => {
        const on = value === o.key;
        return (
          <Press
            key={o.key}
            accessibilityRole="tab"
            accessibilityLabel={o.a11yLabel ?? o.label}
            accessibilityState={{ selected: on }}
            haptic="selection"
            feedback="none"
            onPress={() => onChange(o.key)}
            className="flex-1 rounded-full flex-row items-center justify-center py-2.5"
            // Colores fijos según el modo (la clase oscura no siempre llegaba al texto y la solapa apagada no se leía).
            style={[{ gap: 6, paddingHorizontal: 6 }, on && !item ? { backgroundColor: dark ? '#62F0B6' : '#5B31A3' } : null]}
          >
            <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ fontSize: 14.5, fontWeight: '800', flexShrink: 1, color: on ? (dark ? '#14093a' : '#fff') : dark ? '#E4D6FF' : '#8149C2' }}>
              {o.label}
            </Text>
            {o.dot ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.dangerFill }} /> : null}
          </Press>
        );
      })}
    </View>
  );
}
