import { useEffect } from 'react';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDecay, withSpring, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Coin } from '@/components/ui/Coin';

// La moneda de Puntos gira al entrar a la pantalla (`visit` cambia en cada entrada), al tocarla y con el dedo.
// Es una sola imagen que rota, a propósito: con canto y reflejo eran 16 capas animadas a la vez y trababa la entrada.
export function SpinCoin({ size, visit }: { size: number; visit: number }) {
  const reduced = useReducedMotion();
  const angle = useSharedValue(0);
  const start = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    angle.set(-720);
    angle.set(withTiming(0, { duration: 1500, easing: Easing.out(Easing.cubic) }));
  }, [angle, reduced, visit]);

  // Al soltar termina siempre de frente, nunca de canto.
  const settle = () => {
    'worklet';
    angle.set(withSpring(Math.round(angle.get() / 360) * 360, { damping: 16, stiffness: 90 }));
  };
  const pan = Gesture.Pan().activeOffsetX([-6, 6])
    .onStart(() => { start.set(angle.get()); })
    .onUpdate((e) => { angle.set(start.get() + e.translationX * 1.6); })
    .onEnd((e) => {
      if (Math.abs(e.velocityX) > 300) angle.set(withDecay({ velocity: e.velocityX * 1.4, deceleration: 0.996 }, (ok) => { if (ok) settle(); }));
      else settle();
    });
  const tap = Gesture.Tap().onEnd(() => {
    if (!reduced) angle.set(withTiming(Math.round(angle.get() / 360) * 360 + 360, { duration: 1000, easing: Easing.out(Easing.cubic) }));
  });
  const style = useAnimatedStyle(() => ({ transform: [{ perspective: 600 }, { rotateY: `${angle.get()}deg` }] }));
  return (
    <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
      <Animated.View style={[{ width: size, height: size }, style]}>
        <Coin size={size} />
      </Animated.View>
    </GestureDetector>
  );
}
