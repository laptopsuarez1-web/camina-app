import { useId } from 'react';
import { Image, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgLinear, Path, Polygon, Stop } from 'react-native-svg';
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
  // La cinta usa su propia letra, un poco más chica en tamaños chicos para que «PIONERO» quepa entre las puntas.
  const rf = Math.max(7.5, size * 0.15);
  return (
    <View accessible accessibilityLabel="Insignia Pionero: estuvo en Camina desde antes del lanzamiento"
      style={{ width: size, height: size + (label ? font * 1.1 : 0), alignItems: 'center' }}>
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
          <Image source={PIES} style={{ width: size * 0.5, height: size * 0.5, marginTop: -size * 0.05, tintColor: '#62F0B6' }} />
          <Text allowFontScaling={false} style={{ ...heavy(), fontSize: size * 0.11, lineHeight: size * 0.13, color: '#B6FFE2', letterSpacing: 1, marginTop: -size * 0.06 }}>2026</Text>
        </View>
      </View>
      {label && (
        // Cinta de sello (no la etiqueta redonda de las otras): banda menta con las puntas cortadas que se doblan atrás.
        <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, width: size * 1.36, height: font * 2.05, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={size * 1.36} height={font * 2.05} viewBox="0 0 130 30" preserveAspectRatio="none" style={{ position: 'absolute' }}>
            <Defs>
              <SvgLinear id={`${id}c`} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={PIONEER_LOOK.pill[0]} />
                <Stop offset="1" stopColor={PIONEER_LOOK.pill[1]} />
              </SvgLinear>
            </Defs>
            {/* Puntas de atrás (más oscuras) con el corte en V. */}
            <Polygon points="1,11 24,11 24,29 1,29 8,20" fill="#1F7A66" stroke="#1d1729" strokeWidth={1.2} strokeLinejoin="round" />
            <Polygon points="129,11 106,11 106,29 129,29 122,20" fill="#1F7A66" stroke="#1d1729" strokeWidth={1.2} strokeLinejoin="round" />
            {/* Doblez: la sombra donde la banda pasa por delante de las puntas. */}
            <Polygon points="16,23 24,23 24,29" fill="#0E3326" />
            <Polygon points="114,23 106,23 106,29" fill="#0E3326" />
            {/* Banda de adelante, apenas curvada como una cinta. */}
            <Path d="M16,5 Q65,0 114,5 L114,23 Q65,18 16,23 Z" fill={`url(#${id}c)`} stroke="#1d1729" strokeWidth={1.4} strokeLinejoin="round" />
          </Svg>
          <Text allowFontScaling={false} numberOfLines={1} style={{ color: PIONEER_LOOK.ink, fontWeight: '900', fontSize: rf, letterSpacing: rf * 0.1, marginTop: -font * 0.32 }}>{PIONEER_TAG.toUpperCase()}</Text>
        </View>
      )}
    </View>
  );
}
