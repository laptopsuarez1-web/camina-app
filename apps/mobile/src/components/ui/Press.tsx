import { forwardRef, useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, type PressableProps, type PressableStateCallbackType, type StyleProp, type View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { cssInterop, useColorScheme } from 'nativewind';
import { buzz } from '@/lib/haptics';
import { PressTickContext } from '@/components/ui/ReactiveIcon';

// Reemplazo de Pressable con respuesta al toque en menos de 100 ms:
// - 'scale' (por defecto): la tarjeta o botón se achica a 0,97, se oscurece un poco y vuelve con un rebote suave (igual en iPhone y Android).
// - 'row': fila de una lista agrupada; se resalta el fondo, sin escala.
// - 'none': sin respuesta (fondos que cierran una hoja, etc.). También queda en 'none' si el estilo ocupa toda la pantalla.
// `haptic` agrega la vibración suave del sistema al tocar: 'selection' (cambiar pestaña, filtro o interruptor) o 'light' (acción principal).
export type PressFeedback = 'scale' | 'row' | 'none';
type Props = PressableProps & { className?: string; feedback?: PressFeedback; haptic?: 'selection' | 'light' };

function fillsScreen(style: StyleProp<ViewStyle>, className?: string) {
  const flat = StyleSheet.flatten(style) as ViewStyle | undefined;
  if (flat && (flat.position === 'absolute' || flat.flex === 1)) return true;
  return !!className && /(^|\s)(absolute|inset-0)(\s|$)/.test(className);
}

// Pressable que anima su escala en el hilo de UI. Solo para estilos fijos y sin `transform` propio (ver Press).
const APressable = Animated.createAnimatedComponent(Pressable);
cssInterop(APressable, { className: 'style' });

const Springy = forwardRef<View, PressableProps & { className?: string; pressed: boolean }>(function Springy({ pressed, style, ...rest }, ref) {
  const reduced = useReducedMotion();
  const s = useSharedValue(1);
  useEffect(() => {
    if (reduced) return;
    s.set(pressed ? withTiming(0.965, { duration: 90 }) : withSpring(1, { damping: 11, stiffness: 320, mass: 0.7 }));
  }, [pressed, reduced, s]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <APressable ref={ref} style={[style as StyleProp<ViewStyle>, anim]} {...rest} />;
});

export const Press = forwardRef<View, Props>(function Press({ style, feedback, haptic, onPress, onPressIn, onPressOut, className, children, ...rest }, ref) {
  const dark = useColorScheme().colorScheme === 'dark';
  const [pressed, setPressed] = useState(false);
  // Cuenta los toques: los íconos de adentro (IconBubble) lo leen para reaccionar.
  const [taps, setTaps] = useState(0);
  const isFn = typeof style === 'function';
  const mode: PressFeedback = feedback ?? (!isFn && fillsScreen(style, className) ? 'none' : 'scale');

  const springy = mode === 'scale' && !isFn && !(StyleSheet.flatten(style as StyleProp<ViewStyle>) as ViewStyle | undefined)?.transform;

  // El efecto se calcula con el estado "apretado" y se suma como un estilo más: así NativeWind sigue uniendo `className` con `style`
  // (si `style` fuera una función, `className` se perdería).
  let extra: ViewStyle | undefined;
  if (pressed && mode !== 'none' && !rest.disabled) {
    if (mode === 'row') extra = { backgroundColor: dark ? 'rgba(255,255,255,0.10)' : 'rgba(91,49,163,0.08)' };
    else if (springy) extra = { opacity: Platform.OS === 'android' ? 0.85 : 0.92 };
    else if (Platform.OS === 'android') extra = { opacity: 0.82 };
    else extra = { transform: [{ scale: 0.97 }], opacity: 0.92 };
  }

  const Box = (springy ? Springy : Pressable) as typeof Pressable;
  return (
    <Box
      {...(springy ? { pressed: pressed && !rest.disabled } : null)}
      ref={ref}
      className={className}
      onPress={haptic ? (e) => { buzz[haptic](); onPress?.(e); } : onPress}
      onPressIn={(e) => { setPressed(true); setTaps((n) => n + 1); onPressIn?.(e); }}
      onPressOut={(e) => { setPressed(false); onPressOut?.(e); }}
      style={isFn ? (state) => [(style as (s: PressableStateCallbackType) => StyleProp<ViewStyle>)(state), extra] : [style as StyleProp<ViewStyle>, extra]}
      {...rest}
    >
      {typeof children === 'function'
        ? (state: PressableStateCallbackType) => <PressTickContext.Provider value={taps}>{(children as (s: PressableStateCallbackType) => ReactNode)(state)}</PressTickContext.Provider>
        : <PressTickContext.Provider value={taps}>{children as ReactNode}</PressTickContext.Provider>}
    </Box>
  );
});
