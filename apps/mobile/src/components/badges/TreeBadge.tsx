import { useId } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgLinear, Path, Rect, Stop } from 'react-native-svg';
import { Text } from '@/components/ui/Text';
import { heavy } from '@/components/ruta/heavy';

export const TREE_TAG = 'Árbol encendido';

// Insignia «Árbol encendido» (0172): todo el grupo cuyo árbol de Navidad llegó a la estrella. Medalla redonda con aro
// dorado y verde, el árbol con luces adentro y el año; la misma etiqueta abajo que las demás insignias.
export function TreeBadge({ size = 62, label = true, glow = true, year = 2026 }: { size?: number; label?: boolean; glow?: boolean; year?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const font = Math.max(9.5, Math.round(size * 0.16 * 10) / 10);
  return (
    <View accessible accessibilityLabel={`Insignia Árbol encendido ${year}: su grupo encendió el árbol de Navidad`}
      style={{ width: size, height: size + (label ? font * 0.9 : 0), alignItems: 'center' }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, shadowColor: '#FFD166', shadowOpacity: glow ? 0.6 : 0, shadowRadius: size / 4.5, shadowOffset: { width: 0, height: 0 }, elevation: glow ? 8 : 0 }}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <SvgLinear id={`${id}r`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FFF1B8" />
              <Stop offset="0.5" stopColor="#FFC94D" />
              <Stop offset="1" stopColor="#2FB57A" />
            </SvgLinear>
            <SvgLinear id={`${id}i`} x1="0.2" y1="0" x2="0.8" y2="1">
              <Stop offset="0" stopColor="#164A37" />
              <Stop offset="1" stopColor="#0B2A20" />
            </SvgLinear>
            <SvgLinear id={`${id}t`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#4BD796" />
              <Stop offset="1" stopColor="#13774F" />
            </SvgLinear>
          </Defs>
          <Circle cx={50} cy={50} r={48} fill={`url(#${id}r)`} />
          <Circle cx={50} cy={50} r={41} fill={`url(#${id}i)`} />
          <Circle cx={50} cy={50} r={36.5} fill="none" stroke="#FFD166" strokeOpacity={0.35} strokeWidth={1.2} strokeDasharray="0.1 3.4" strokeLinecap="round" />
          {/* Árbol: tres pisos, tronco y estrella encendida. */}
          <Rect x={46.5} y={66} width={7} height={8} rx={1.5} fill="#8A5A3A" />
          <Path d="M50 40 L71 67 Q 50 71 29 67 Z" fill={`url(#${id}t)`} />
          <Path d="M50 30 L66 52 Q 50 56 34 52 Z" fill={`url(#${id}t)`} />
          <Path d="M50 21 L61 38 Q 50 41 39 38 Z" fill={`url(#${id}t)`} />
          <Path d="M50 11 L52.6 16.6 L58.6 17.2 L54 21.2 L55.4 27.2 L50 24 L44.6 27.2 L46 21.2 L41.4 17.2 L47.4 16.6 Z" fill="#FFD166" stroke="#FFF6D6" strokeWidth={0.8} />
          {[[40, 61, '#FF5D6A'], [50, 63, '#FFD166'], [60, 61, '#8FB8FF'], [44, 47, '#FF9AD1'], [56, 47, '#62F0B6'], [50, 35, '#FF5D6A']].map(([x, y, c], i) => (
            <Circle key={i} cx={x as number} cy={y as number} r={2.3} fill={c as string} stroke="#fff" strokeOpacity={0.6} strokeWidth={0.5} />
          ))}
        </Svg>
        {/* Con la etiqueta abajo, el año la taparía: solo se muestra sin etiqueta. */}
        {label ? null : (
          <View pointerEvents="none" style={{ position: 'absolute', bottom: size * 0.06, left: 0, right: 0, alignItems: 'center' }}>
            <Text allowFontScaling={false} style={{ ...heavy(), fontSize: size * 0.1, lineHeight: size * 0.12, color: '#FFE3A0', letterSpacing: 1 }}>{year}</Text>
          </View>
        )}
      </View>
      {label && (
        <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, left: -size, right: -size, alignItems: 'center' }}>
          <LinearGradient colors={['#FFE08A', '#F5B83D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={{ paddingHorizontal: font * 0.75, paddingVertical: font * 0.18, borderRadius: 999, borderWidth: 1.5, borderColor: '#1d1729' }}>
            <Text allowFontScaling={false} numberOfLines={1} style={{ color: '#3B2A07', fontWeight: '800', fontSize: font, letterSpacing: 0.2 }}>Árbol</Text>
          </LinearGradient>
        </View>
      )}
    </View>
  );
}
