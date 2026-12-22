import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '@/components/ui/Text';
import { heavy } from '@/components/ruta/heavy';
import { PODIUM_TAG, type PodiumPos } from '@/hooks/useBadges';

// Colores del podio de la app (los mismos escalones oro, plata y bronce de la escena "Subiste al podio").
export const PODIUM_LOOK: Record<PodiumPos, { ring: [string, string]; ink: string; num: string }> = {
  1: { ring: ['#FFE7A3', '#E2B33C'], ink: '#5a3d00', num: '#FFE7A3' },
  2: { ring: ['#EEF1F6', '#AEB6C4'], ink: '#3a4150', num: '#EEF1F6' },
  3: { ring: ['#F3C9A4', '#C9824E'], ink: '#5a2d0c', num: '#F3C9A4' },
};

// Canto de la insignia cuando gira en 3D: claro y oscuro del mismo metal.
export const PODIUM_EDGE: Record<PodiumPos, [string, string]> = { 1: ['#E2B33C', '#9C7214'], 2: ['#AEB6C4', '#737C8C'], 3: ['#C9824E', '#8A4F27'] };

// Insignia del podio del ranking global semanal: el mismo círculo con aro y etiqueta abajo que las de los locales,
// con el puesto en grande adentro. El oro brilla. `times` > 1 suma una marca "×2" arriba a la derecha.
// `locked` = todavía no la ganó (aro apagado, sin etiqueta).
export function PodiumBadge({ position, size = 62, times = 1, label = true, locked = false }: {
  position: PodiumPos; size?: number; times?: number; label?: boolean; locked?: boolean;
}) {
  const look = PODIUM_LOOK[position];
  const gold = position === 1 && !locked;
  const b = Math.max(3, Math.round(size / 14));
  const font = Math.max(9.5, Math.round(size * 0.16 * 10) / 10);
  const showLabel = label && !locked;
  return (
    <View accessible accessibilityLabel={locked ? `Insignia semanal del ${position}.º puesto, sin ganar` : `Insignia semanal: ${position}.º del ranking semanal${times > 1 ? `, ${times} veces` : ''}`}
      style={{ width: size, height: size + (showLabel ? font * 0.9 : 0), alignItems: 'center' }}>
      <View style={{
        width: size, height: size, borderRadius: size / 2,
        shadowColor: gold ? '#FFD166' : look.ring[1], shadowOpacity: locked ? 0 : gold ? 0.75 : 0.35, shadowRadius: size / (gold ? 4 : 7), shadowOffset: { width: 0, height: 0 }, elevation: locked ? 0 : gold ? 8 : 3,
      }}>
        <LinearGradient colors={locked ? ['#4A3B6E', '#2F1E5C'] : look.ring} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size / 2, padding: b }}>
          <LinearGradient colors={['#3B2577', '#200A52']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }}
            style={{ flex: 1, borderRadius: size, alignItems: 'center', justifyContent: 'center' }}>
            <Text allowFontScaling={false} style={{ ...heavy(), fontSize: size * 0.5, lineHeight: size * 0.6, color: locked ? '#6E5F96' : look.num }}>{position}</Text>
          </LinearGradient>
        </LinearGradient>
        {times > 1 && !locked ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: -2, right: -4, minWidth: font * 2, paddingHorizontal: font * 0.35, height: font * 1.7, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: look.ring[1], borderWidth: 1.5, borderColor: '#1d1729' }}>
            <Text allowFontScaling={false} style={{ color: look.ink, fontWeight: '800', fontSize: font * 0.95 }}>×{times}</Text>
          </View>
        ) : null}
      </View>
      {showLabel && (
        // Igual que la etiqueta de nivel de los locales: nunca se parte en dos líneas.
        <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, left: -size, right: -size, alignItems: 'center' }}>
          <LinearGradient colors={look.ring} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={{ paddingHorizontal: font * 0.75, paddingVertical: font * 0.18, borderRadius: 999, borderWidth: 1.5, borderColor: '#1d1729' }}>
            <Text allowFontScaling={false} numberOfLines={1} style={{ color: look.ink, fontWeight: '800', fontSize: font, letterSpacing: 0.2 }}>{PODIUM_TAG.semana}</Text>
          </LinearGradient>
        </View>
      )}
    </View>
  );
}
