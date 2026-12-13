import { useId } from 'react';
import { Image, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Ellipse, LinearGradient as SvgLinear, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Text } from '@/components/ui/Text';

// Los pies del logo (mismo archivo que la pantalla de carga) y un pie suelto.
const PIES = require('@/../assets/logo-pies-mint.png');
const PIE = require('@/../assets/pie-izq-mint.png');
const BAIFO = require('@/../assets/baifo/asoma.webp');

export type PioneerShape = 'aurora' | 'oro' | 'paso' | 'icono' | 'baifo' | 'rombo';

// Cada boceto: aro, color de los pies, etiqueta y brillo. Todos son el mismo círculo que las demás insignias de la app.
const LOOKS: Record<PioneerShape, { ring: string[]; feet: string; pill: [string, string]; ink: string; glow: string; core: [string, string] }> = {
  // Aro tornasol (menta → celeste → morado → rosa), como luz de aurora.
  aurora: { ring: ['#62F0B6', '#5CD8F5', '#8B4FD1', '#F08BD8', '#62F0B6'], feet: '#62F0B6', pill: ['#9BFFD8', '#3FD69B'], ink: '#0E3326', glow: '#62F0B6', core: ['#3B2577', '#1A0842'] },
  // El logo de Camina en oro sobre el morado de la app.
  oro: { ring: ['#FFF1B8', '#FFD97A', '#E2B33C', '#B8841F', '#FFE7A3'], feet: '#FFD97A', pill: ['#FFE7A3', '#E2B33C'], ink: '#4a3200', glow: '#FFD166', core: ['#3B2577', '#1A0842'] },
  // El primer paso: un solo pie grande, aro menta que pasa al morado.
  paso: { ring: ['#B6FFE2', '#62F0B6', '#3FD69B', '#8B4FD1', '#B6FFE2'], feet: '#62F0B6', pill: ['#9BFFD8', '#3FD69B'], ink: '#0E3326', glow: '#62F0B6', core: ['#3B2577', '#1A0842'] },
  // Más arriesgados. Cuadrado redondeado como el ícono de la app y los logos de los locales.
  icono: { ring: ['#B6FFE2', '#62F0B6', '#8B4FD1', '#5B31A3', '#62F0B6'], feet: '#62F0B6', pill: ['#9BFFD8', '#3FD69B'], ink: '#0E3326', glow: '#62F0B6', core: ['#4A2D8F', '#1A0842'] },
  // El Baifo asomándose adentro de la ficha.
  baifo: { ring: ['#FFE7A3', '#62F0B6', '#3FD69B', '#8B4FD1', '#FFE7A3'], feet: '#62F0B6', pill: ['#9BFFD8', '#3FD69B'], ink: '#0E3326', glow: '#62F0B6', core: ['#5B3AA8', '#2A1060'] },
  // Rombo (un cuadrado parado en la punta): se ve distinto a todas.
  rombo: { ring: ['#FFF1B8', '#62F0B6', '#5CD8F5', '#8B4FD1', '#F08BD8'], feet: '#62F0B6', pill: ['#9BFFD8', '#3FD69B'], ink: '#0E3326', glow: '#62F0B6', core: ['#3B2577', '#1A0842'] },
};
const SQUARE: PioneerShape[] = ['icono', 'baifo'];
export const PIONEER_LOOK = LOOKS.aurora;
export const PIONEER_TAG = 'Pionero';

// Destello de 4 puntas.
const SPARK = 'M0,-10 C1.2,-2.4 2.4,-1.2 10,0 C2.4,1.2 1.2,2.4 0,10 C-1.2,2.4 -2.4,1.2 -10,0 C-2.4,-1.2 -1.2,-2.4 0,-10 Z';

// Insignia «Pionero» (0152): para quienes tenían Camina antes del lanzamiento oficial (15 dic 2026). Un círculo como las
// demás insignias, con el logo adentro, y la misma etiqueta abajo.
export function PioneerBadge({ size = 62, label = true, glow = true, shape = 'aurora' }: { size?: number; label?: boolean; glow?: boolean; shape?: PioneerShape }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const look = LOOKS[shape];
  const font = Math.max(9.5, Math.round(size * 0.16 * 10) / 10);
  const n = look.ring.length - 1;
  return (
    <View accessible accessibilityLabel="Insignia Pionero: estuvo en Camina desde antes del lanzamiento"
      style={{ width: size, height: size + (label ? font * 0.9 : 0), alignItems: 'center' }}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
          <Defs>
            <SvgLinear id={`${id}r`} x1="0" y1="0" x2="1" y2="1">
              {look.ring.map((c, i) => <Stop key={i} offset={String(i / n)} stopColor={c} />)}
            </SvgLinear>
            <RadialGradient id={`${id}i`} cx="50%" cy="38%" r="65%">
              <Stop offset="0" stopColor={look.core[0]} />
              <Stop offset="1" stopColor={look.core[1]} />
            </RadialGradient>
            <SvgLinear id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.28} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </SvgLinear>
          </Defs>
          {SQUARE.includes(shape) ? (
            <>
              {glow ? <Rect x={3} y={3} width={94} height={94} rx={28} fill="none" stroke={look.glow} strokeOpacity={0.22} strokeWidth={5} /> : null}
              <Rect x={5} y={5} width={90} height={90} rx={26} fill={`url(#${id}r)`} />
              <Rect x={12.5} y={12.5} width={75} height={75} rx={19} fill={`url(#${id}i)`} stroke="#1d1729" strokeWidth={1.5} />
            </>
          ) : shape === 'rombo' ? (
            <>
              {glow ? <Rect x={17} y={17} width={66} height={66} rx={14} fill="none" stroke={look.glow} strokeOpacity={0.22} strokeWidth={5} transform="rotate(45 50 50)" /> : null}
              <Rect x={18.5} y={18.5} width={63} height={63} rx={13} fill={`url(#${id}r)`} transform="rotate(45 50 50)" />
              <Rect x={25} y={25} width={50} height={50} rx={9} fill={`url(#${id}i)`} stroke="#1d1729" strokeWidth={1.5} transform="rotate(45 50 50)" />
            </>
          ) : (
            <>
              {glow ? <Circle cx={50} cy={50} r={46} fill="none" stroke={look.glow} strokeOpacity={0.22} strokeWidth={6} /> : null}
              <Circle cx={50} cy={50} r={45} fill={`url(#${id}r)`} />
              <Circle cx={50} cy={50} r={37} fill={`url(#${id}i)`} stroke="#1d1729" strokeWidth={1.5} />
            </>
          )}
          {/* Brillo de vidrio arriba: le da volumen sin cargar. */}
          <Ellipse cx={50} cy={30} rx={27} ry={14} fill={`url(#${id}s)`} />
          {/* Destello arriba a la derecha, sobre el aro. */}
          <Path d={SPARK} fill="#FFFFFF" transform="translate(80 20) scale(0.75)" />
          <Path d={SPARK} fill="#FFFFFF" opacity={0.8} transform="translate(88 33) scale(0.35)" />
        </Svg>
        <View pointerEvents="none" style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          {shape === 'baifo' ? (
            // Recortado al cuadrado de adentro: el Baifo se asoma desde abajo.
            <View style={{ position: 'absolute', left: size * 0.125, top: size * 0.125, width: size * 0.75, height: size * 0.75, borderRadius: size * 0.19, overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end' }}>
              <Image source={BAIFO} resizeMode="contain" style={{ width: size * 0.78, height: size * 0.64, marginBottom: -size * 0.02 }} />
            </View>
          ) : shape === 'rombo' ? (
            <Image source={PIES} style={{ width: size * 0.5, height: size * 0.5, tintColor: look.feet }} />
          ) : shape === 'paso' ? (
            <Image source={PIE} style={{ width: size * 0.25, height: size * 0.525, tintColor: look.feet, transform: [{ rotate: '-14deg' }] }} />
          ) : (
            <Image source={PIES} style={{ width: size * 0.62, height: size * 0.62, tintColor: look.feet }} />
          )}
        </View>
      </View>
      {label && (
        // Igual que la etiqueta de las otras insignias: nunca se parte en dos líneas.
        <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, left: -size, right: -size, alignItems: 'center' }}>
          <LinearGradient colors={look.pill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={{ paddingHorizontal: font * 0.75, paddingVertical: font * 0.18, borderRadius: 999, borderWidth: 1.5, borderColor: '#1d1729' }}>
            <Text allowFontScaling={false} numberOfLines={1} style={{ color: look.ink, fontWeight: '800', fontSize: font, letterSpacing: 0.2 }}>{PIONEER_TAG}</Text>
          </LinearGradient>
        </View>
      )}
    </View>
  );
}
