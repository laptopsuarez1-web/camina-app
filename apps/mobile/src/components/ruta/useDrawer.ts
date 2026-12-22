import { useEffect, useMemo, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import { Easing, Extrapolation, interpolate, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withTiming, runOnJS } from 'react-native-reanimated';

type At = 'min' | 'mid' | 'full';
const ROW = 52; // una sola fila

// Panel que sube y baja pegado al dedo, con tres alturas: `min` (una fila), `mid` (la cabecera) y `full` (todo). Todo el
// contenido está siempre armado: al deslizar solo cambia el alto, sin que nada aparezca de golpe.
export function useDrawer(maxHeight: number) {
  const reduced = useReducedMotion();
  const [at, setAt] = useState<At>('mid');
  const [headH, setHeadH] = useState(0);
  const [bodyH, setBodyH] = useState(0);
  const mid = headH ? headH + 2 : 0; // + bordes
  const full = Math.min(mid + bodyH, Math.max(maxHeight, mid));
  const scrolls = mid + bodyH > full + 1;

  // Lo que el dedo lo separó de su altura de reposo. Así, si cambia el contenido, el panel queda bien solo.
  const rest = at === 'min' ? ROW : at === 'full' ? full : mid;
  const h = useSharedValue(-1); // -1: en reposo
  const from = useSharedValue(0);
  const held = useSharedValue(false);
  // Soltar el dedo encima de un local después de deslizar no cuenta como tocarlo.
  const dragging = useSharedValue(0);
  // Ya acomodado, el alto vuelve a depender del contenido.
  useEffect(() => {
    const t = setTimeout(() => { if (!held.get()) h.set(-1); }, 400);
    return () => clearTimeout(t);
  }, [rest, h, held]);

  const { headPan, bodyPan, settle } = useMemo(() => {
    const done = (to: At) => setAt(to);
    const settle = (to: At, start: number) => {
      'worklet';
      const target = to === 'min' ? ROW : to === 'full' ? full : mid;
      if (h.get() < 0) h.set(start);
      h.set(withTiming(target, { duration: reduced ? 0 : 280, easing: Easing.out(Easing.cubic) }));
      runOnJS(done)(to);
    };
    const pan = () => Gesture.Pan()
      .activeOffsetY([-8, 8])
      .failOffsetX([-24, 24])
      .onStart(() => {
        held.set(true);
        dragging.set(1);
        from.set(h.get() < 0 ? rest : h.get());
      })
      .onUpdate((e) => {
        const y = from.get() - e.translationY;
        // Pasado el tope cede un poco, como un elástico.
        h.set(y > full ? full + (y - full) * 0.12 : Math.max(ROW, y));
      })
      .onEnd((e) => {
        // Hacia donde iba el dedo: un empujón corto alcanza para pasar a la altura siguiente.
        const goal = h.get() - e.velocityY * 0.18;
        const stops: [At, number][] = [['min', ROW], ['mid', mid], ['full', full]];
        let best = stops[0];
        for (const s of stops) if (Math.abs(s[1] - goal) < Math.abs(best[1] - goal)) best = s;
        settle(best[0], h.get());
      })
      .onFinalize(() => {
        held.set(false);
        dragging.set(withDelay(80, withTiming(0, { duration: 0 })));
      });
    return { headPan: pan(), bodyPan: pan().enabled(!scrolls), settle };
  }, [from, full, h, dragging, held, mid, reduced, rest, scrolls]);

  const now = useDerivedValue(() => (h.get() < 0 ? rest : h.get()));
  const boxStyle = useAnimatedStyle(() => ({ height: now.get() || undefined, opacity: mid ? 1 : 0 }));
  const rowStyle = useAnimatedStyle(() => ({ opacity: mid ? interpolate(now.get(), [ROW, ROW + (mid - ROW) * 0.4], [1, 0], Extrapolation.CLAMP) : 0 }));
  const headStyle = useAnimatedStyle(() => ({ opacity: mid ? interpolate(now.get(), [ROW, ROW + (mid - ROW) * 0.6], [0, 1], Extrapolation.CLAMP) : 1 }));
  const bodyStyle = useAnimatedStyle(() => ({ opacity: full > mid ? interpolate(now.get(), [mid, mid + (full - mid) * 0.5], [0, 1], Extrapolation.CLAMP) : 0 }));

  return {
    at, scrolls, headPan, bodyPan, boxStyle, rowStyle, headStyle, bodyStyle,
    onHead: (e: LayoutChangeEvent) => setHeadH(Math.round(e.nativeEvent.layout.height)),
    onBody: (_w: number, height: number) => setBodyH(Math.round(height)),
    toggle: () => { if (!dragging.get()) settle(at === 'mid' ? 'full' : 'mid', rest); },
    tap: (fn: () => void) => () => { if (!dragging.get()) fn(); },
  };
}
