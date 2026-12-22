import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { fitCamera, lens, MAP_BG, projector, TILT, visibleTiles, type Camera3D, type LL, type Pad } from './camera';

type Project = (lat: number, lng: number) => { x: number; y: number };

// Mapa 3D de la ciudad para las tarjetas y vistas quietas (Ruta, Pasos dobles, Premios, ficha del local).
// El plano se inclina con perspectiva y los pines van parados encima. No es un mapa de Google: no gasta memoria de
// mapa ni se traba al deslizar la pantalla, y se ve igual en iPhone, Android y la vista web.
// Al aparecer, la ciudad se inclina desde arriba y después entran los pines.
export function City3D({ camera, fit, overlay, enter = true }: {
  camera?: Camera3D | ((width: number, height: number) => Camera3D);
  fit?: { points: LL[]; pad: Pad; maxZoom?: number };
  overlay?: (project: Project, size: { width: number; height: number }) => React.ReactNode;
  enter?: boolean;
}) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { width, height } = size;
  const fixed = typeof camera === 'function' ? (width ? camera(width, height) : null) : camera;
  const cam = width ? (fixed ?? (fit ? fitCamera(fit.points, width, height, fit.pad, fit.maxZoom) : null)) : null;
  const camKey = cam ? `${cam.center.latitude.toFixed(6)},${cam.center.longitude.toFixed(6)},${cam.zoom.toFixed(2)}` : '';
  // eslint-disable-next-line react-hooks/exhaustive-deps -- la cámara se compara por su valor
  const tiles = useMemo(() => (cam ? visibleTiles(cam, width, height) : []), [camKey, width, height]);

  const still = useReducedMotion() || !enter;
  const up = useSharedValue(still ? 1 : 0);
  const pins = useSharedValue(still ? 1 : 0);
  const ready = !!cam;
  useEffect(() => {
    if (!ready || still) return;
    up.set(withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) }));
    pins.set(withDelay(650, withTiming(1, { duration: 380, easing: Easing.out(Easing.quad) })));
  }, [ready, still, up, pins]);
  const p = lens(height || 1);
  const plane = useAnimatedStyle(() => ({
    transform: [{ perspective: p }, { rotateX: `${TILT - 26 * (1 - up.get())}deg` }, { scale: 1 + 0.12 * (1 - up.get()) }],
  }));
  const top = useAnimatedStyle(() => ({ opacity: pins.get(), transform: [{ translateY: -14 * (1 - pins.get()) }] }));

  return (
    <View
      style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: MAP_BG }]}
      onLayout={(e: LayoutChangeEvent) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setSize((s) => (Math.abs(s.width - w) < 1 && Math.abs(s.height - h) < 1 ? s : { width: w, height: h }));
      }}
    >
      {cam ? (
        <>
          <Animated.View style={[StyleSheet.absoluteFill, plane]}>
            {tiles.map((t) => (
              // Medio píxel de más: sin esto, inclinado, se ve una línea fina entre mosaicos.
              <Image key={t.key} source={{ uri: t.uri }} cachePolicy="memory-disk" transition={220} accessible={false}
                style={{ position: 'absolute', left: t.left, top: t.top, width: t.size + 0.6, height: t.size + 0.6 }} />
            ))}
          </Animated.View>
          {/* Bruma del horizonte: la ciudad se pierde a lo lejos. */}
          <LinearGradient pointerEvents="none" colors={['#2c1a6b', 'rgba(44,26,107,0.55)', 'rgba(44,26,107,0)']} locations={[0, 0.45, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: height * 0.34 }} />
          {overlay ? <Animated.View style={[StyleSheet.absoluteFill, top]} pointerEvents="box-none">{overlay(projector(cam, width, height), size)}</Animated.View> : null}
        </>
      ) : null}
    </View>
  );
}

// Pin parado sobre el mapa: la punta (abajo, al medio) queda en el lugar exacto.
// `foot`: aire que el dibujo del pin trae debajo de la punta. Los de adelante tapan a los de atrás.
export function Standing({ at, width, height, foot = 0, lift = 0, children }: {
  at: { x: number; y: number }; width: number; height: number; foot?: number; lift?: number; children: React.ReactNode;
}) {
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: at.x - width / 2, top: at.y - height + foot, width, height, zIndex: Math.max(1, Math.round(at.y) + 1000 + lift) }}>
      {children}
    </View>
  );
}
