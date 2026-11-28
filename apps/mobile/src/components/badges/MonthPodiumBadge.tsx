import { useId } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, LinearGradient as SvgLinear, Polygon, Stop } from 'react-native-svg';
import { Text } from '@/components/ui/Text';
import { heavy } from '@/components/ruta/heavy';
import { podiumLabel, type PodiumPos } from '@/hooks/useBadges';
import { rutaMonthName, rutaMonthShort } from '@/hooks/useRuta';
import { PODIUM_LOOK } from './PodiumBadge';

// Insignia del podio del ranking global del MES: hexágono (la semanal es un círculo) con el puesto y el mes adentro,
// los mismos colores oro, plata y bronce y la misma etiqueta abajo. `month` = día 1 del mes ('2026-11-01').
// `locked` = todavía no la ganó (borde apagado, sin mes ni etiqueta).
export function MonthPodiumBadge({ position, month, size = 62, label = true, locked = false }: {
  position: PodiumPos; month?: string | null; size?: number; label?: boolean; locked?: boolean;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const look = PODIUM_LOOK[position];
  const ring: [string, string] = locked ? ['#4A3B6E', '#2F1E5C'] : look.ring;
  const ink = locked ? '#6E5F96' : look.num;
  const font = Math.max(9.5, Math.round(size * 0.16 * 10) / 10);
  const showLabel = label && !locked;
  const mes = month && !locked ? rutaMonthShort(month) : '';
  return (
    <View accessible accessibilityLabel={locked ? `Insignia ${podiumLabel(position)} del ranking del mes, sin ganar` : `Insignia ${podiumLabel(position)}: ${position}.º del ranking de ${month ? rutaMonthName(month) : 'el mes'}`}
      style={{ width: size, height: size + (showLabel ? font * 0.9 : 0), alignItems: 'center' }}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
          <Defs>
            <SvgLinear id={`${id}r`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={ring[0]} />
              <Stop offset="1" stopColor={ring[1]} />
            </SvgLinear>
            <SvgLinear id={`${id}i`} x1="0.2" y1="0" x2="0.8" y2="1">
              <Stop offset="0" stopColor="#3B2577" />
              <Stop offset="1" stopColor="#200A52" />
            </SvgLinear>
          </Defs>
          <Polygon points="50,2 92,26 92,74 50,98 8,74 8,26" fill={`url(#${id}r)`} strokeLinejoin="round" stroke={`url(#${id}r)`} strokeWidth={4} />
          <Polygon points="50,12 83.5,31 83.5,69 50,88 16.5,69 16.5,31" fill={`url(#${id}i)`} strokeLinejoin="round" stroke="#200A52" strokeWidth={2} />
        </Svg>
        <View pointerEvents="none" style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text allowFontScaling={false} style={{ ...heavy(), fontSize: size * (mes ? 0.4 : 0.46), lineHeight: size * (mes ? 0.46 : 0.56), color: ink }}>{position}</Text>
          {mes ? <Text allowFontScaling={false} style={{ ...heavy(), fontSize: size * 0.13, lineHeight: size * 0.16, color: ink, letterSpacing: 1 }}>{mes}</Text> : null}
        </View>
      </View>
      {showLabel && (
        // Igual que la etiqueta de las otras insignias: nunca se parte en dos líneas.
        <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, left: -size, right: -size, alignItems: 'center' }}>
          <LinearGradient colors={look.ring} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={{ paddingHorizontal: font * 0.75, paddingVertical: font * 0.18, borderRadius: 999, borderWidth: 1.5, borderColor: '#1d1729' }}>
            <Text allowFontScaling={false} numberOfLines={1} style={{ color: look.ink, fontWeight: '800', fontSize: font, letterSpacing: 0.2 }}>{podiumLabel(position)}</Text>
          </LinearGradient>
        </View>
      )}
    </View>
  );
}
