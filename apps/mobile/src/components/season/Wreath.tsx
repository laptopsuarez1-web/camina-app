import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { Circle, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

// Corona navideña para poner alrededor del logo de Camina (hojas, bayas y un moño abajo), como en el ícono de Navidad.
// Se dibuja en una caja de 640 unidades (viewBox -64 -46 640 640): el logo (512) va adentro y la corona sobresale.
const C = 256;

function leaves() {
  const out: { x: number; y: number; rot: number; s: number; tone: 0 | 1 }[] = [];
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a = (-90 + (i * 360) / n) * (Math.PI / 180);
    // No hay hojas justo abajo: ahí va el moño.
    if (Math.abs(((i * 360) / n + 360) % 360 - 180) < 20) continue;
    const x = C + 246 * Math.cos(a);
    const y = C + 246 * Math.sin(a);
    const deg = (a * 180) / Math.PI + 90;
    out.push({ x, y, rot: deg - 32, s: 0.95, tone: 0 });
    out.push({ x: C + 246 * Math.cos(a + 0.11), y: C + 246 * Math.sin(a + 0.11), rot: deg + 30, s: 0.82, tone: 1 });
  }
  return out;
}
const LEAVES = leaves();
// Capa de atrás: hojas más oscuras entre las de adelante, para que la corona se vea tupida.
const BACK = Array.from({ length: 22 }, (_, i) => {
  const deg = -90 + 8 + (i * 360) / 22;
  if (Math.abs(((deg + 450) % 360) - 180) < 22) return null;
  const a = (deg * Math.PI) / 180;
  return { x: C + 250 * Math.cos(a), y: C + 250 * Math.sin(a), rot: deg + 90 + (i % 2 ? 48 : -48) };
}).filter((x): x is { x: number; y: number; rot: number } => !!x);
// Bolitas doradas entre las bayas.
const BAUBLES = [-50, 80, 130, 230].map((d) => {
  const a = (d * Math.PI) / 180;
  return { x: C + 252 * Math.cos(a), y: C + 252 * Math.sin(a) };
});
// Lucecitas de la corona (las anima WreathLights): ángulos en grados.
export const WREATH_LIGHTS = [-90, -45, 0, 45, 135, 180, 225];
export const WREATH_LIGHT_COLORS = ['#FFD166', '#FF5D6A', '#62F0B6', '#FFD166', '#8FB8FF', '#FF9AD1', '#FFD166'];
const BERRIES = [-70, -30, 10, 50, 110, 150, 210, 250].map((d) => {
  const a = (d * Math.PI) / 180;
  return { x: C + 240 * Math.cos(a), y: C + 240 * Math.sin(a) };
});

export function Wreath() {
  return (
    <G>
      <Defs>
        <LinearGradient id="wr-l0" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#3FC98A" />
          <Stop offset="1" stopColor="#1E8A5C" />
        </LinearGradient>
        <LinearGradient id="wr-l1" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#2FA772" />
          <Stop offset="1" stopColor="#146A47" />
        </LinearGradient>
        <LinearGradient id="wr-gold" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFF1B8" />
          <Stop offset="0.5" stopColor="#F2C14E" />
          <Stop offset="1" stopColor="#B7841F" />
        </LinearGradient>
        <LinearGradient id="wr-bow" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FF6B70" />
          <Stop offset="1" stopColor="#B81D33" />
        </LinearGradient>
      </Defs>
      {BACK.map((l, i) => (
        <G key={`b${i}`} transform={`translate(${l.x} ${l.y}) rotate(${l.rot}) scale(0.9)`}>
          <Path d="M0 0 C 14 -12 22 -30 0 -52 C -22 -30 -14 -12 0 0 Z" fill="#0F5A3C" />
        </G>
      ))}
      {LEAVES.map((l, i) => (
        <G key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.rot}) scale(${l.s})`}>
          <Path d="M0 0 C 16 -12 26 -32 0 -56 C -26 -32 -16 -12 0 0 Z" fill={`url(#wr-l${l.tone})`} />
          <Path d="M0 -4 L0 -48" stroke="#0F5A3C" strokeOpacity={0.5} strokeWidth={2.5} strokeLinecap="round" />
        </G>
      ))}
      {BERRIES.map((b, i) => (
        <G key={i}>
          <Circle cx={b.x} cy={b.y} r={14} fill="#E5414D" />
          <Circle cx={b.x - 4.5} cy={b.y - 4.5} r={4.5} fill="#FFA3A8" />
        </G>
      ))}
      {BAUBLES.map((b, i) => (
        <G key={`g${i}`}>
          <Circle cx={b.x} cy={b.y} r={16} fill="url(#wr-gold)" />
          <Circle cx={b.x - 5} cy={b.y - 6} r={4.5} fill="#FFFBE6" opacity={0.9} />
        </G>
      ))}
      {/* Moño. */}
      <G transform="translate(256 506)">
        <Path d="M-6 8 L-40 74 L-16 66 L0 82 L10 14 Z" fill="#A3162C" />
        <Path d="M6 8 L40 74 L16 66 L0 82 L-10 14 Z" fill="#C92E3E" />
        <Path d="M0 0 L-72 -36 C -100 -12 -94 28 -64 32 Z" fill="url(#wr-bow)" />
        <Path d="M0 0 L72 -36 C 100 -12 94 28 64 32 Z" fill="url(#wr-bow)" />
        <Path d="M-16 -8 L-58 -26" stroke="#FF9AA0" strokeOpacity={0.6} strokeWidth={5} strokeLinecap="round" />
        <Circle r={19} fill="#FF5D6A" />
        <Circle cx={-6} cy={-6} r={6} fill="#FFB3B6" />
      </G>
    </G>
  );
}

// Lucecitas que titilan sobre la corona (para la pantalla de carga). Van en una caja del mismo tamaño que la corona.
export function WreathLights({ box }: { box: number }) {
  const reduced = useReducedMotion();
  const k = box / 640;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', width: box, height: box }}>
      {WREATH_LIGHTS.map((deg, i) => {
        const a = (deg * Math.PI) / 180;
        // Coordenadas del viewBox (-64 -46) a píxeles de la caja.
        const x = (C + 232 * Math.cos(a) + 64) * k;
        const y = (C + 232 * Math.sin(a) + 46) * k;
        return <WreathLight key={i} x={x} y={y} size={Math.max(5, 22 * k)} color={WREATH_LIGHT_COLORS[i]} delay={i * 230} still={reduced} />;
      })}
    </View>
  );
}

function WreathLight({ x, y, size, color, delay, still }: { x: number; y: number; size: number; color: string; delay: number; still: boolean }) {
  const v = useSharedValue(still ? 1 : 0.35);
  useEffect(() => {
    if (still) return;
    v.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 520, easing: Easing.out(Easing.quad) }), withTiming(0.3, { duration: 900, easing: Easing.in(Easing.quad) })), -1, false));
    return () => cancelAnimation(v);
  }, [v, delay, still]);
  const st = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ scale: 0.75 + v.value * 0.35 }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x - size, top: y - size, width: size * 2, height: size * 2, alignItems: 'center', justifyContent: 'center' }, st]}>
      <View style={{ position: 'absolute', width: size * 2, height: size * 2, borderRadius: size, backgroundColor: color, opacity: 0.28 }} />
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, borderWidth: Math.max(1, size * 0.18), borderColor: '#FFFFFFAA' }} />
    </Animated.View>
  );
}
