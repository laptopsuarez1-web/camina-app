import { useId } from 'react';
import { Image, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Ellipse, LinearGradient as SvgLinear, Path, Rect, Stop } from 'react-native-svg';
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

// Escudo (las del ranking son círculo y hexágono): borde de afuera y el de adentro, un poco más chico.
const SHIELD_OUT = 'M50,3 C62,9 76,12 90,12 C92,12 93,13 93,15 L93,46 C93,72 74,88 50,97 C26,88 7,72 7,46 L7,15 C7,13 8,12 10,12 C24,12 38,9 50,3 Z';
const SHIELD_IN = 'M50,12.5 C60,17.5 72,20 84,20.5 L84,46 C84,66 69,79 50,87 C31,79 16,66 16,46 L16,20.5 C28,20 40,17.5 50,12.5 Z';

// Banderín con corte en V abajo y su varilla arriba.
const FLAG_OUT = 'M15,9 L85,9 L85,94 L50,76 L15,94 Z';
const FLAG_IN = 'M23,16 L77,16 L77,81 L50,67 L23,81 Z';

// Hojas de laurel a los dos costados del círculo (de abajo hacia arriba).
const LEAVES = [30, 52, 74, 96, 118, 140].flatMap((deg) => [-1, 1].map((side) => {
  const a = (deg * Math.PI) / 180;
  const r = 41;
  const x = 50 + side * r * Math.sin(a);
  const y = 52 + r * Math.cos(a);
  // Hacia dónde sigue la rama (de abajo hacia arriba), un poco abierta hacia afuera.
  const tangent = (Math.atan2(-Math.sin(a), side * Math.cos(a)) * 180) / Math.PI;
  return { x, y, rot: tangent - side * 28, key: `${side}-${deg}` };
}));
// Las dos ramas (tallo fino) por debajo de las hojas.
const STEMS = [-1, 1].map((side) => {
  const p = (deg: number) => { const a = (deg * Math.PI) / 180; return `${(50 + side * 38 * Math.sin(a)).toFixed(1)},${(52 + 38 * Math.cos(a)).toFixed(1)}`; };
  return `M${p(18)} A38,38 0 0,${side === 1 ? 0 : 1} ${p(146)}`;
});

export type PioneerShape = 'escudo' | 'laurel' | 'banderin';

// Insignia «Pionero» (0152): para quienes tenían Camina antes del lanzamiento oficial (15 dic 2026). Escudo menta que
// pasa al morado, los pies del logo adentro con el año, y la misma etiqueta abajo que las demás insignias.
export function PioneerBadge({ size = 62, label = true, glow = true, shape = 'escudo' }: { size?: number; label?: boolean; glow?: boolean; shape?: PioneerShape }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const font = Math.max(9.5, Math.round(size * 0.16 * 10) / 10);
  return (
    <View accessible accessibilityLabel="Insignia Pionero: estuvo en Camina desde antes del lanzamiento"
      style={{ width: size, height: size + (label ? font * 0.9 : 0), alignItems: 'center' }}>
      <View style={{ width: size, height: size }}>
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
          {shape === 'escudo' ? (
            <>
              {glow ? <Path d={SHIELD_OUT} fill="none" stroke={PIONEER_LOOK.glow} strokeOpacity={0.25} strokeWidth={7} strokeLinejoin="round" /> : null}
              <Path d={SHIELD_OUT} fill={`url(#${id}r)`} stroke={`url(#${id}r)`} strokeWidth={2} strokeLinejoin="round" />
              <Path d={SHIELD_IN} fill={`url(#${id}i)`} stroke="#200A52" strokeWidth={2} strokeLinejoin="round" />
            </>
          ) : shape === 'banderin' ? (
            <>
              {glow ? <Path d={FLAG_OUT} fill="none" stroke={PIONEER_LOOK.glow} strokeOpacity={0.25} strokeWidth={7} strokeLinejoin="round" /> : null}
              <Path d={FLAG_OUT} fill={`url(#${id}r)`} stroke={`url(#${id}r)`} strokeWidth={2} strokeLinejoin="round" />
              <Path d={FLAG_IN} fill={`url(#${id}i)`} stroke="#200A52" strokeWidth={2} strokeLinejoin="round" />
              <Rect x={8} y={3} width={84} height={8} rx={4} fill="#E2B33C" stroke="#1d1729" strokeWidth={1.5} />
              <Circle cx={8} cy={7} r={5} fill="#FFE7A3" stroke="#1d1729" strokeWidth={1.5} />
              <Circle cx={92} cy={7} r={5} fill="#FFE7A3" stroke="#1d1729" strokeWidth={1.5} />
            </>
          ) : (
            <>
              {STEMS.map((d) => <Path key={d} d={d} fill="none" stroke="#3FD69B" strokeWidth={1.6} strokeLinecap="round" />)}
              {LEAVES.map((l) => (
                <Ellipse key={l.key} cx={l.x} cy={l.y} rx={8} ry={3.4} transform={`rotate(${l.rot.toFixed(1)} ${l.x.toFixed(1)} ${l.y.toFixed(1)})`}
                  fill={`url(#${id}r)`} stroke="#1d1729" strokeWidth={0.8} />
              ))}
              {glow ? <Circle cx={50} cy={50} r={33} fill="none" stroke={PIONEER_LOOK.glow} strokeOpacity={0.3} strokeWidth={6} /> : null}
              <Circle cx={50} cy={50} r={33} fill={`url(#${id}r)`} />
              <Circle cx={50} cy={50} r={28} fill={`url(#${id}i)`} stroke="#200A52" strokeWidth={2} />
            </>
          )}
        </Svg>
        <View pointerEvents="none" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: size * (shape === 'banderin' ? 0.14 : shape === 'laurel' ? 0 : 0.04) }}>
          <Image source={PIES} style={{ width: size * (shape === 'laurel' ? 0.4 : 0.46), height: size * (shape === 'laurel' ? 0.4 : 0.46), marginTop: -size * 0.04, tintColor: '#62F0B6' }} />
          <Text allowFontScaling={false} style={{ ...heavy(), fontSize: size * 0.105, lineHeight: size * 0.13, color: '#B6FFE2', letterSpacing: 1, marginTop: -size * 0.07 }}>2026</Text>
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
