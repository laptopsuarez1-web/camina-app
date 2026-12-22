import { forwardRef, useEffect, useImperativeHandle, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, interpolate, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

export type CardOrigin = { x: number; y: number; width: number; height: number };
export type GrowHandle = { close: (done: () => void) => void };

// La ficha del local crece desde la foto de la tarjeta que se tocó, y al cerrar vuelve a ella.
// Es una ventana redondeada que pasa del lugar de la foto a toda la pantalla; la ficha de adentro no se vuelve a acomodar,
// solo cambia de escala. Sin `origin` (mapa, Inicio, local sin foto) se dibuja tal cual y el panel sube como siempre.
export const GrowFromCard = forwardRef<GrowHandle, { origin: CardOrigin | null; onOpened: () => void; onClosing: () => void; children: ReactNode }>(function GrowFromCard({ origin, onOpened, onClosing, children }, ref) {
  const { width: W, height: H } = useWindowDimensions();
  // Lugar de partida fijo mientras la ficha está abierta.
  const [from] = useState(origin);
  const k = useSharedValue(from ? 0 : 1);
  useEffect(() => {
    if (!from) { onOpened(); return; }
    k.set(withTiming(1, { duration: 380, easing: Easing.bezier(0.2, 0.8, 0.2, 1) }, (ok) => { if (ok) runOnJS(onOpened)(); }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al abrir
  }, []);
  useImperativeHandle(ref, () => ({
    close: (done) => {
      if (!from) { done(); return; }
      onClosing();
      k.set(withTiming(0, { duration: 300, easing: Easing.bezier(0.4, 0, 0.2, 1) }, () => { runOnJS(done)(); }));
    },
  }));
  const dim = useAnimatedStyle(() => ({ opacity: 0.55 * k.value }));
  const box = useAnimatedStyle(() => {
    if (!from || k.value >= 1) return { left: 0, top: 0, width: W, height: H, borderRadius: 0 };
    return {
      left: from.x * (1 - k.value),
      top: from.y * (1 - k.value),
      width: interpolate(k.value, [0, 1], [from.width, W]),
      height: interpolate(k.value, [0, 1], [from.height, H]),
      borderRadius: 24 * (1 - k.value),
    };
  });
  const page = useAnimatedStyle(() => ({ transform: [{ scale: from ? interpolate(k.value, [0, 1], [from.width / W, 1]) : 1 }] }));
  if (!from) return <>{children}</>;
  return (
    <View style={{ flex: 1 }}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, dim]} />
      <Animated.View style={[{ position: 'absolute', overflow: 'hidden' }, box]}>
        <Animated.View style={[{ width: W, height: H, transformOrigin: '0% 0%' }, page]}>{children}</Animated.View>
      </Animated.View>
    </View>
  );
});
