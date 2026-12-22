import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '@/theme/tokens';

const ACircle = Animated.createAnimatedComponent(Circle);

// Un tramo del aro grande: se llena según `k` (0 a 1).
function Arc({ k, center, r, color, width, opacity }: { k: SharedValue<number>; center: number; r: number; color: string; width: number; opacity: number }) {
  const c = 2 * Math.PI * r;
  const props = useAnimatedProps(() => ({ strokeDashoffset: c - k.value * c }));
  return <ACircle cx={center} cy={center} r={r} stroke={color} strokeOpacity={opacity} strokeWidth={width} fill="none" strokeLinecap="round" strokeDasharray={`${c} ${c}`} animatedProps={props} />;
}

interface ProgressRingProps {
  size?: number;
  strokeWidth?: number;
  radius?: number;
  progress: number; // 0..1
  trackColor?: string;
  progressColor?: string;
  // Aro fino interior (por ejemplo, avance hacia el próximo Punto), con brillo y punta luminosa.
  innerProgress?: number; // 0..1
  innerColor?: string;
  innerRadius?: number;
  innerStrokeWidth?: number;
  // Con volumen (Inicio): el aro grande se ve como un tubo con luz y se llena al abrir. Mismo tamaño y mismos colores.
  volume?: boolean;
  children?: React.ReactNode;
}

export function ProgressRing({
  size = 250,
  strokeWidth = 26,
  radius,
  progress,
  trackColor = 'rgba(255,255,255,0.1)',
  progressColor = colors.mint,
  innerProgress,
  innerColor = '#2CFFAE',
  innerRadius = 80,
  innerStrokeWidth = 7,
  volume = false,
  children,
}: ProgressRingProps) {
  const r = radius ?? (size - strokeWidth) / 2;
  const clamped = Math.min(1, Math.max(0, progress));
  const reduced = useReducedMotion();
  const k = useSharedValue(volume && !reduced ? 0 : clamped);
  useEffect(() => {
    k.set(volume && !reduced ? withTiming(clamped, { duration: 1100, easing: Easing.out(Easing.cubic) }) : clamped);
  }, [k, clamped, volume, reduced]);
  // Tubo: del borde oscuro al centro claro, con una línea de luz. Un solo valor animado mueve todas las capas.
  const tube: [string, number, number, number][] = volume
    ? [
        ['#3CC491', strokeWidth, 1, 0], ['#48D29D', strokeWidth - 3, 1, 0.3], ['#55E2A9', strokeWidth - 6, 1, 0.8], [progressColor, strokeWidth - 9, 1, 1.4],
        ['#74F4C0', strokeWidth - 13, 1, 2.4], ['#86F7CA', strokeWidth - 17, 1, 3.4], ['#9BFBD6', strokeWidth - 21, 1, 4.2],
      ]
    : [[progressColor, strokeWidth, 1, 0]];

  const hasInner = innerProgress != null;
  const ir = innerRadius;
  const ic = 2 * Math.PI * ir;
  const ip = Math.min(1, Math.max(0, innerProgress ?? 0));
  const angle = 2 * Math.PI * ip;
  const tipX = size / 2 + ir * Math.cos(angle);
  const tipY = size / 2 + ir * Math.sin(angle);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={trackColor} strokeWidth={strokeWidth} fill="none" />
        {volume ? (
          <>
            {/* Canal hundido por donde corre el aro. */}
            <Circle cx={size / 2} cy={size / 2} r={r + strokeWidth / 2 - 1} stroke="rgba(0,0,0,0.28)" strokeWidth={2} fill="none" />
            <Circle cx={size / 2} cy={size / 2} r={r - strokeWidth / 2 + 1} stroke="rgba(255,255,255,0.14)" strokeWidth={1.5} fill="none" />
          </>
        ) : null}
        {clamped > 0 ? tube.map(([color, w, o, dr], i) => (
          <Arc key={i} k={k} center={size / 2} r={r + dr} color={color} width={w} opacity={o} />
        )) : null}
        {hasInner && (
          <>
            <Circle cx={size / 2} cy={size / 2} r={ir} stroke="rgba(255,255,255,0.12)" strokeWidth={innerStrokeWidth} fill="none" />
            {/* brillo: el mismo trazo, más ancho y muy transparente, por capas */}
            {ip > 0 && (
              <>
                {[innerStrokeWidth + 12, innerStrokeWidth + 7, innerStrokeWidth + 3].map((w, i) => (
                  <Circle
                    key={w}
                    cx={size / 2}
                    cy={size / 2}
                    r={ir}
                    stroke={innerColor}
                    strokeOpacity={[0.07, 0.11, 0.2][i]}
                    strokeWidth={w}
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={`${ic} ${ic}`}
                    strokeDashoffset={ic - ip * ic}
                  />
                ))}
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={ir}
                  stroke={innerColor}
                  strokeWidth={innerStrokeWidth}
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={`${ic} ${ic}`}
                  strokeDashoffset={ic - ip * ic}
                />
                {/* punta luminosa */}
                <Circle cx={tipX} cy={tipY} r={innerStrokeWidth + 6} fill={innerColor} fillOpacity={0.18} />
                <Circle cx={tipX} cy={tipY} r={innerStrokeWidth + 2} fill={innerColor} fillOpacity={0.35} />
                <Circle cx={tipX} cy={tipY} r={innerStrokeWidth / 2 + 1.5} fill="#EFFFF9" />
              </>
            )}
          </>
        )}
      </Svg>
      {children}
    </View>
  );
}
