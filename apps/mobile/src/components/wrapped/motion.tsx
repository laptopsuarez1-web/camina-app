import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { buzz } from '@/lib/haptics';

// Movimiento del resumen del mes. Solo se mueve la lámina que la persona está mirando: la copia que se captura para compartir
// (y la que se ve con "reducir movimiento") se dibuja quieta y completa, nunca a medio animar.
const MotionOn = createContext(false);
export function MotionProvider({ on, children }: { on: boolean; children: ReactNode }) {
  return <MotionOn.Provider value={on}>{children}</MotionOn.Provider>;
}
export const useMotionOn = () => useContext(MotionOn);

// Resorte con un poco de rebote: los bloques "caen" en su lugar como stickers pegados.
const SPRING = { damping: 13, stiffness: 140, mass: 0.9 } as const;
const SOFT = { damping: 18, stiffness: 120, mass: 1 } as const;

export type From = 'up' | 'down' | 'left' | 'right' | 'pop' | 'drop' | 'stamp' | 'fade';

// Un bloque que entra a los `delay` ms: sube, baja, entra de costado, aparece de golpe ("pop"), cae girando ("drop")
// o se estampa como un sello ("stamp"). `rotate` es la inclinación final (los stickers quedan un poco torcidos).
export function Enter({ delay = 0, from = 'up', dist = 34, rotate = 0, style, children }: { delay?: number; from?: From; dist?: number; rotate?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const on = useMotionOn();
  const k = useSharedValue(on ? 0 : 1);
  useEffect(() => {
    if (!on) return;
    k.value = 0;
    const cfg = from === 'up' || from === 'down' || from === 'fade' ? SOFT : SPRING;
    k.value = withDelay(delay, from === 'fade' ? withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }) : withSpring(1, cfg));
    return () => cancelAnimation(k);
  }, [on, delay, from, k]);
  const a = useAnimatedStyle(() => {
    const v = k.value;
    const o = Math.min(1, Math.max(0, v * 2.2));
    const inv = 1 - v;
    switch (from) {
      case 'up': return { opacity: o, transform: [{ translateY: inv * dist }, { rotate: `${rotate}deg` }] };
      case 'down': return { opacity: o, transform: [{ translateY: -inv * dist }, { rotate: `${rotate}deg` }] };
      case 'left': return { opacity: o, transform: [{ translateX: -inv * dist * 6 }, { rotate: `${rotate - inv * 8}deg` }] };
      case 'right': return { opacity: o, transform: [{ translateX: inv * dist * 6 }, { rotate: `${rotate + inv * 8}deg` }] };
      case 'pop': return { opacity: o, transform: [{ scale: 0.35 + 0.65 * v }, { rotate: `${rotate - inv * 14}deg` }] };
      case 'drop': return { opacity: o, transform: [{ translateY: -inv * dist * 9 }, { rotate: `${rotate - inv * 16}deg` }] };
      case 'stamp': return { opacity: Math.min(1, Math.max(0, v * 3)), transform: [{ scale: 1 + inv * 1.4 }, { rotate: `${rotate + inv * 18}deg` }] };
      default: return { opacity: o };
    }
  });
  if (!on) return <Animated.View style={[style, rotate ? { transform: [{ rotate: `${rotate}deg` }] } : null]}>{children}</Animated.View>;
  return <Animated.View style={[style, a]}>{children}</Animated.View>;
}

// Gira despacio y sin parar (las estrellas con picos). Quieta en la copia para compartir.
export function Spin({ seconds = 16, children, style }: { seconds?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const on = useMotionOn();
  const k = useSharedValue(0);
  useEffect(() => {
    if (!on) return;
    k.value = withRepeat(withTiming(1, { duration: seconds * 1000, easing: Easing.linear }), -1);
    return () => cancelAnimation(k);
  }, [on, seconds, k]);
  const a = useAnimatedStyle(() => ({ transform: [{ rotate: `${k.value * 360}deg` }] }));
  return <Animated.View style={[style, on ? a : null]}>{children}</Animated.View>;
}

// Flota arriba y abajo (el Baifo, los brillitos).
export function Float({ amp = 6, ms = 1400, delay = 0, children, style }: { amp?: number; ms?: number; delay?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const on = useMotionOn();
  const k = useSharedValue(0);
  useEffect(() => {
    if (!on) return;
    k.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: ms, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: ms, easing: Easing.inOut(Easing.sin) })), -1));
    return () => cancelAnimation(k);
  }, [on, amp, ms, delay, k]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: -amp * k.value }] }));
  return <Animated.View style={[style, on ? a : null]}>{children}</Animated.View>;
}

// Brillo que late: crece, gira un poco y se apaga, una y otra vez.
export function Twinkle({ delay = 0, children, style }: { delay?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const on = useMotionOn();
  const k = useSharedValue(on ? 0 : 1);
  useEffect(() => {
    if (!on) return;
    k.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 520, easing: Easing.out(Easing.back(2)) }), withTiming(0.55, { duration: 900, easing: Easing.inOut(Easing.sin) }), withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) })), -1, false));
    return () => cancelAnimation(k);
  }, [on, delay, k]);
  const a = useAnimatedStyle(() => ({ opacity: Math.min(1, k.value * 1.6), transform: [{ scale: k.value }, { rotate: `${(1 - k.value) * 45}deg` }] }));
  return <Animated.View style={[style, on ? a : null]}>{children}</Animated.View>;
}

// El número gigante "tragamonedas": primero gira al azar con la misma cantidad de cifras, después baja suave hasta
// el valor real y se clava con una vibración. Los números chicos (rachas, días) cuentan de uno en uno desde cero.
export function useRoll(target: number, { delay = 0, spin = 420, settle = 820, step }: { delay?: number; spin?: number; settle?: number; step?: number } = {}): number {
  const on = useMotionOn();
  const [n, setN] = useState(on && target > 0 ? 0 : target);
  const done = useRef(false);
  useEffect(() => {
    if (!on || target <= 0) return;
    done.current = false;
    const small = target < 40;
    const digits = String(Math.round(target)).length;
    const lo = Math.pow(10, digits - 1);
    let raf = 0;
    let last = 0;
    const t0 = Date.now() + delay;
    const total = small ? (step ?? 70) * target : spin + settle;
    const from = Math.round(target * 1.08) + (target > 100 ? 7 : 0);
    const tick = () => {
      const t = Date.now() - t0;
      if (t < 0) {
        raf = requestAnimationFrame(tick);
        return;
      }
      if (small) {
        const q = Math.min(1, t / total);
        setN(Math.round(target * q));
      } else if (t < spin) {
        if (t - last > 55) {
          last = t;
          setN(lo + Math.floor(Math.random() * (lo * 9)));
        }
      } else {
        const q = Math.min(1, (t - spin) / settle);
        setN(Math.round(from - (from - target) * (1 - Math.pow(1 - q, 3))));
      }
      if (t < total) raf = requestAnimationFrame(tick);
      else if (!done.current) {
        done.current = true;
        setN(target);
        buzz.light();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, target, delay, spin, settle, step]);
  return n;
}
