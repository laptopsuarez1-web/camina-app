import { useId } from 'react';
import { View } from 'react-native';
import { LocalImage } from '@/components/ui/LocalImage';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgLinear, Polygon, Stop } from 'react-native-svg';
import { Text } from '@/components/ui/Text';
import { heavy } from '@/components/ruta/heavy';

// Los pies del logo (mismo archivo que la pantalla de carga).
const PIES = require('@/../assets/logo-pies-mint.png');

// Colores de la insignia Pionero: el menta de la marca que pasa al morado, con la etiqueta menta.
export const PIONEER_LOOK = {
  ring: ['#B6FFE2', '#62F0B6', '#8B4FD1'] as [string, string, string],
  pill: ['#9BFFD8', '#3FD69B'] as [string, string],
  ink: '#0E3326',
  glow: '#62F0B6',
};
export const PIONEER_EDGE: [string, string] = ['#3FD69B', '#1F7A66'];
export const PIONEER_TAG = 'Pionero';

// Puntas del sello: 24 picos suaves alrededor (con esquinas redondeadas parece un sello oficial).
function sealPoints(cx: number, cy: number, rOut: number, rIn: number, n = 24) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n - Math.PI / 2;
    const r = i % 2 === 0 ? rOut : rIn;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}
const SEAL = sealPoints(50, 50, 49, 44.5);

// Insignia «Pionero» (0152): para quienes tenían Camina antes del lanzamiento oficial (15 dic 2026). Forma de sello
// (las del ranking son círculo y hexágono), los pies del logo adentro con el año, y la misma etiqueta abajo que las demás.
export function PioneerBadge({ size = 62, label = true, glow = true }: { size?: number; label?: boolean; glow?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const font = Math.max(9.5, Math.round(size * 0.16 * 10) / 10);
  return (
    <View accessible accessibilityLabel="Insignia Pionero: estuvo en Camina desde antes del lanzamiento"
      style={{ width: size, height: size + (label ? font * 0.9 : 0), alignItems: 'center' }}>
      <View style={{
        width: size, height: size, borderRadius: size / 2,
        shadowColor: PIONEER_LOOK.glow, shadowOpacity: glow ? 0.7 : 0, shadowRadius: size / 4.5, shadowOffset: { width: 0, height: 0 }, elevation: glow ? 8 : 0,
      }}>
        <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
          <Defs>
            <SvgLinear id={`${id}r`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={PIONEER_LOOK.ring[0]} />
              <Stop offset="0.45" stopColor={PIONEER_LOOK.ring[1]} />
              <Stop offset="1" stopColor={PIONEER_LOOK.ring[2]} />
            </SvgLinear>
            <SvgLinear id={`${id}i`} x1="0.2" y1="0" x2="0.8" y2="1">
              <Stop offset="0" stopColor="#3B2577" />
              <Stop offset="1" stopColor="#200A52" />
            </SvgLinear>
          </Defs>
          <Polygon points={SEAL} fill={`url(#${id}r)`} stroke={`url(#${id}r)`} strokeWidth={3} strokeLinejoin="round" />
          <Circle cx={50} cy={50} r={37} fill={`url(#${id}i)`} stroke="#200A52" strokeWidth={2} />
          {/* Aro fino de puntos: detalle de sello. */}
          <Circle cx={50} cy={50} r={32.5} fill="none" stroke="#62F0B6" strokeOpacity={0.35} strokeWidth={1.2} strokeDasharray="0.1 3.4" strokeLinecap="round" />
        </Svg>
        <View pointerEvents="none" style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <LocalImage source={PIES} style={{ width: size * 0.5, height: size * 0.5, marginTop: -size * 0.05, tintColor: '#62F0B6' }} />
          <Text allowFontScaling={false} style={{ ...heavy(), fontSize: size * 0.11, lineHeight: size * 0.13, color: '#B6FFE2', letterSpacing: 1, marginTop: -size * 0.06 }}>2026</Text>
        </View>
      </View>
      {label && (
        // Igual que la etiqueta de las otras insignias: nunca se parte en dos líneas.
        <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, left: -size, right: -size, alignItems: 'center' }}>
          <LinearGradient colors={PIONEER_LOOK.pill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={{ paddingHorizontal: font * 0.75, paddingVertical: font * 0.18, borderRadius: 999, borderWidth: 1.5, borderColor: '#1d1729' }}>
            <Text allowFontScaling={false} numberOfLines={1} style={{ color: PIONEER_LOOK.ink, fontWeight: '800', fontSize: font, letterSpacing: 0.2 }}>{PIONEER_TAG}</Text>
          </LinearGradient>
        </View>
      )}
    </View>
  );
}
