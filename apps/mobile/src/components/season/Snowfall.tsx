import { useEffect, useMemo } from 'react';
import { AppState, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { create } from 'zustand';
import { useChristmas } from '@/hooks/useSeason';

// Nieve navideña. No está siempre: cae unos segundos cada vez que abres la app (o vuelves a ella después de un rato),
// y también cuando cumples tu meta o tu grupo enciende la luz del árbol; se va sola, desvaneciéndose. Solo en temporada y nunca con
// "reducir movimiento". Cualquier pantalla la pide con letItSnow(); la dibuja SnowHost, una sola vez arriba de todo.
// snowing = está cayendo; visible = todavía se ve (incluye el desvanecido final).
type SnowState = { snowing: boolean; visible: boolean };
const useSnowStore = create<SnowState>(() => ({ snowing: false, visible: false }));
let stopTimer: ReturnType<typeof setTimeout> | null = null;
let stopAt = 0;

export function letItSnow(ms = 7000) {
  const at = Date.now() + ms;
  if (at <= stopAt && useSnowStore.getState().snowing) return;
  stopAt = at;
  if (stopTimer) clearTimeout(stopTimer);
  useSnowStore.setState({ snowing: true, visible: true });
  stopTimer = setTimeout(() => useSnowStore.setState({ snowing: false }), ms);
}

function snowGone() {
  if (!useSnowStore.getState().snowing) useSnowStore.setState({ visible: false });
}

// Números repetibles: cada copo tiene siempre el mismo tamaño y recorrido.
function rng(seed: number) {
  let x = seed;
  return () => {
    x = (x * 9301 + 49297) % 233280;
    return x / 233280;
  };
}

type Flake = { x: number; size: number; fall: number; delay: number; sway: number; opacity: number; crystal: boolean; spin: number };

function makeFlakes(n: number, width: number): Flake[] {
  const r = rng(17);
  return Array.from({ length: n }, () => {
    const near = r() > 0.72; // algunos copos más grandes y rápidos, "más cerca"
    return {
      x: r() * width,
      size: near ? 5 + r() * 3 : 2.2 + r() * 2.6,
      fall: near ? 4200 + r() * 1800 : 6500 + r() * 3500,
      delay: r() * 3200,
      sway: 8 + r() * 18,
      opacity: near ? 0.9 : 0.45 + r() * 0.35,
      // Los copos de adelante son cristales de 6 puntas que giran despacio; los de atrás, puntitos.
      crystal: near,
      spin: (r() > 0.5 ? 1 : -1) * (5000 + r() * 4000),
    };
  });
}

// Cristal de nieve de 6 brazos con ramitas.
const ARM = 'M0 0 L0 -10 M0 -4 L-3 -7 M0 -4 L3 -7 M0 -7.2 L-2 -9.2 M0 -7.2 L2 -9.2';
function Crystal({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="-11 -11 22 22">
      <Circle r={7} fill="#FFFFFF" opacity={0.12} />
      <G stroke="#FFFFFF" strokeWidth={1.5} strokeLinecap="round" fill="none">
        {[0, 60, 120, 180, 240, 300].map((r) => <Path key={r} d={ARM} transform={`rotate(${r})`} />)}
      </G>
    </Svg>
  );
}

function FlakeView({ f, height }: { f: Flake; height: number }) {
  const y = useSharedValue(-20);
  const sx = useSharedValue(0);
  const rot = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(f.delay, withRepeat(withTiming(height + 20, { duration: f.fall, easing: Easing.linear }), -1, false));
    sx.value = withDelay(
      f.delay,
      withRepeat(withSequence(withTiming(f.sway, { duration: 1600, easing: Easing.inOut(Easing.sin) }), withTiming(-f.sway, { duration: 1600, easing: Easing.inOut(Easing.sin) })), -1, true),
    );
    if (f.crystal) rot.value = withRepeat(withTiming(f.spin > 0 ? 360 : -360, { duration: Math.abs(f.spin), easing: Easing.linear }), -1, false);
    return () => {
      cancelAnimation(y);
      cancelAnimation(sx);
      cancelAnimation(rot);
    };
  }, [f, height, y, sx, rot]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { translateX: sx.value }, { rotate: `${rot.value}deg` }] }));
  if (f.crystal) {
    const s = f.size * 2.6;
    return (
      <Animated.View style={[{ position: 'absolute', left: f.x - s / 2, top: -s / 2, width: s, height: s, opacity: f.opacity }, style]}>
        <Crystal size={s} />
      </Animated.View>
    );
  }
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: f.x,
          top: 0,
          width: f.size,
          height: f.size,
          borderRadius: f.size / 2,
          backgroundColor: '#FFFFFF',
          opacity: f.opacity,
          shadowColor: '#FFFFFF',
          shadowOpacity: 0.8,
          shadowRadius: f.size,
          shadowOffset: { width: 0, height: 0 },
        },
        style,
      ]}
    />
  );
}

// La nieve en sí: entra suave, cae y al apagarse se desvanece (no se corta de golpe).
export function Snowfall({ active, density = 34, onGone }: { active: boolean; density?: number; onGone?: () => void }) {
  const { width, height } = useWindowDimensions();
  const flakes = useMemo(() => makeFlakes(density, width), [density, width]);
  const fade = useSharedValue(0);
  useEffect(() => {
    if (active) fade.value = withTiming(1, { duration: 700 });
    else fade.value = withTiming(0, { duration: 1400 }, (done) => {
      if (done && onGone) runOnJS(onGone)();
    });
  }, [active, fade, onGone]);
  const style = useAnimatedStyle(() => ({ opacity: fade.value }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      {flakes.map((f, i) => <FlakeView key={i} f={f} height={height} />)}
    </Animated.View>
  );
}

// Va una sola vez en el layout de las pestañas, encima de todo.
const SNOW_FOR_MS = 9000;

export function SnowHost() {
  const christmas = useChristmas();
  const reduced = useReducedMotion();
  // Cada vez que se abre la app (con la pantalla ya lista) y cada vez que se vuelve a ella después de un rato.
  useEffect(() => {
    if (!christmas || reduced) return;
    const first = setTimeout(() => letItSnow(SNOW_FOR_MS), 1200);
    let lastBg = 0;
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'background') lastBg = Date.now();
      else if (st === 'active' && lastBg && Date.now() - lastBg > 60_000) letItSnow(SNOW_FOR_MS);
    });
    return () => { clearTimeout(first); sub.remove(); };
  }, [christmas, reduced]);
  const { snowing, visible } = useSnowStore();
  if (!visible || !christmas || reduced) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Snowfall active={snowing} onGone={snowGone} />
    </View>
  );
}
