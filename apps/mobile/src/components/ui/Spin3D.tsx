import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDecay, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Polygon } from 'react-native-svg';

// Pieza con volumen de verdad (insignias, moneda): cara, dorso y canto. Gira en 3D sola al aparecer y después con el dedo.
// Solo Reanimated, en el hilo de UI: no necesita ninguna librería nativa nueva, así que puede ir por OTA.
// El canto son capas finas entre la cara y el dorso, corridas según el ángulo. Con "reducir movimiento" queda quieta de frente.
export type SpinShape = 'circle' | 'hex' | 'seal';
const PERSPECTIVE = 900;
const LAYERS = 12;
const HEX = '50,2 92,26 92,74 50,98 8,74 8,26';

function Slice({ shape, size, color }: { shape: SpinShape; size: number; color: string }) {
  if (shape === 'circle') return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {shape === 'hex' ? <Polygon points={HEX} fill={color} stroke={color} strokeWidth={4} strokeLinejoin="round" /> : <Circle cx={50} cy={50} r={48} fill={color} />}
    </Svg>
  );
}

function Layer({ i, angle, tilt, thickness, children }: { i: number; angle: SharedValue<number>; tilt: SharedValue<number>; thickness: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const a = (angle.value * Math.PI) / 180;
    // De atrás hacia adelante según qué lado mira a la persona.
    const side = Math.cos(a) >= 0 ? 1 : -1;
    const z = side * (i / (LAYERS - 1) - 0.5) * thickness;
    return { transform: [{ perspective: PERSPECTIVE }, { translateX: Math.sin(a) * z }, { rotateX: `${tilt.value}deg` }, { rotateY: `${angle.value}deg` }] };
  });
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, style]}>{children}</Animated.View>;
}

export function Spin3D({ size, front, back, shape = 'circle', edge, thickness = size * 0.09, turns = 1, rest = 0, drag = true, delay = 0, visit = 0 }: {
  size: number; front: ReactNode; back: ReactNode; shape?: SpinShape;
  // Color claro y oscuro del canto.
  edge: [string, string];
  thickness?: number;
  // Vueltas al aparecer y ángulo en que queda (un poco de costado se nota el volumen).
  turns?: number; rest?: number;
  // Sin `drag` es solo para mirar (festejos): no toma el dedo. `delay`: espera antes de la vuelta de entrada.
  drag?: boolean;
  delay?: number;
  // Al cambiar, repite la vuelta de entrada (una pantalla que queda montada y a la que se vuelve a entrar).
  visit?: number;
}) {
  const reduced = useReducedMotion();
  const angle = useSharedValue(reduced ? 0 : rest - 360 * turns);
  const tilt = useSharedValue(0);
  const start = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    angle.set(rest - 360 * turns);
    angle.set(withDelay(delay, withTiming(rest, { duration: 700 + 500 * turns, easing: Easing.out(Easing.cubic) })));
  }, [angle, delay, reduced, rest, turns, visit]);

  const settle = () => {
    'worklet';
    // Al soltar termina mostrando la cara o el dorso más cercano, nunca de canto.
    angle.set(withSpring(Math.round((angle.value - rest) / 180) * 180 + rest, { damping: 16, stiffness: 90 }));
  };
  const pan = Gesture.Pan().enabled(drag).activeOffsetX([-6, 6])
    .onBegin(() => { start.set(angle.value); })
    .onUpdate((e) => {
      angle.set(start.value + e.translationX * 0.9);
      tilt.set(Math.max(-22, Math.min(22, -e.translationY * 0.15)));
    })
    .onEnd((e) => {
      tilt.set(withSpring(0));
      if (Math.abs(e.velocityX) > 300) angle.set(withDecay({ velocity: e.velocityX * 0.9, deceleration: 0.996 }, (ok) => { if (ok) settle(); }));
      else settle();
    });
  const tap = Gesture.Tap().onEnd(() => {
    if (!reduced) angle.set(withTiming(Math.round((angle.value - rest) / 180) * 180 + rest + 360, { duration: 1100, easing: Easing.out(Easing.cubic) }));
  });

  const frontStyle = useAnimatedStyle(() => {
    const a = (angle.value * Math.PI) / 180;
    return { opacity: Math.cos(a) >= 0 ? 1 : 0, transform: [{ perspective: PERSPECTIVE }, { translateX: (Math.sin(a) * thickness) / 2 }, { rotateX: `${tilt.value}deg` }, { rotateY: `${angle.value}deg` }] };
  });
  const backStyle = useAnimatedStyle(() => {
    const a = (angle.value * Math.PI) / 180;
    return { opacity: Math.cos(a) < 0 ? 1 : 0, transform: [{ perspective: PERSPECTIVE }, { translateX: (-Math.sin(a) * thickness) / 2 }, { rotateX: `${tilt.value}deg` }, { rotateY: `${angle.value + 180}deg` }] };
  });
  // Reflejo que cruza la cara al girar, como luz sobre metal.
  const shine = useAnimatedStyle(() => {
    const s = Math.sin((angle.value * Math.PI) / 180);
    return { opacity: 0.25 + 0.6 * Math.abs(s), transform: [{ translateX: s * size * 1.1 }, { rotate: '22deg' }] };
  });
  const light = (
    <View pointerEvents="none" style={{ position: 'absolute', left: size * 0.05, top: size * 0.05, width: size * 0.9, height: size * 0.9, borderRadius: size, overflow: 'hidden' }}>
      <Animated.View style={[{ position: 'absolute', left: size * 0.27, top: -size * 0.2, width: size * 0.36, height: size * 1.4 }, shine]}>
        <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.5)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ flex: 1 }} />
      </Animated.View>
    </View>
  );
  const face = { position: 'absolute' as const, left: 0, top: 0, width: size, height: size };
  const piece = (
      <View style={{ width: size, height: size }}>
        {Array.from({ length: LAYERS }, (_, i) => (
          <Layer key={i} i={i} angle={angle} tilt={tilt} thickness={thickness}>
            <Slice shape={shape} size={size} color={i % 3 === 1 ? edge[0] : edge[1]} />
          </Layer>
        ))}
        <Animated.View style={[face, backStyle]}>{back}{light}</Animated.View>
        <Animated.View style={[face, frontStyle]}>{front}{light}</Animated.View>
      </View>
  );
  return drag ? <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>{piece}</GestureDetector> : piece;
}
