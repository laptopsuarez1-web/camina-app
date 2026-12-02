import { useEffect, useRef, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { ChevronLeft } from '@/components/icons';
import { colors } from '@/theme/tokens';

const MAX_ZOOM = 4;

// Una foto a pantalla completa: se ve ENTERA (sin recortes), se acerca con pellizco o doble toque y se mueve con el dedo.
function ZoomPhoto({ uri, width: boxW, height: boxH, onZoomed }: { uri: string; width: number; height: number; onZoomed: (z: boolean) => void }) {
  // La foto se ve como tarjeta redondeada del tamaño justo de la imagen (estilo "Fotos" de Pasito): se mide al cargar
  // y se encaja en el espacio disponible sin recortarla. Mientras carga, ocupa el espacio entero.
  const [ratio, setRatio] = useState<number | null>(null);
  const pad = 20;
  const maxW = boxW - pad * 2;
  const width = ratio ? Math.min(maxW, boxH * ratio) : maxW;
  const height = ratio ? width / ratio : boxH;
  const k = useSharedValue(1);
  const k0 = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const x0 = useSharedValue(0);
  const y0 = useSharedValue(0);
  const [zoomed, setZoomed] = useState(false);

  const setZ = (z: boolean) => {
    setZoomed(z);
    onZoomed(z);
  };
  const limit = () => {
    'worklet';
    const lx = (width * k.value - width) / 2;
    const ly = (height * k.value - height) / 2;
    tx.value = Math.min(lx, Math.max(-lx, tx.value));
    ty.value = Math.min(ly, Math.max(-ly, ty.value));
  };
  const reset = () => {
    'worklet';
    k.value = withTiming(1);
    tx.value = withTiming(0);
    ty.value = withTiming(0);
    runOnJS(setZ)(false);
  };

  const pinch = Gesture.Pinch()
    .onStart(() => {
      k0.value = k.value;
    })
    .onUpdate((e) => {
      k.value = Math.min(MAX_ZOOM, Math.max(0.9, k0.value * e.scale));
      limit();
    })
    .onEnd(() => {
      if (k.value <= 1.02) reset();
      else runOnJS(setZ)(true);
    });
  const pan = Gesture.Pan()
    .enabled(zoomed)
    .onStart(() => {
      x0.value = tx.value;
      y0.value = ty.value;
    })
    .onUpdate((e) => {
      tx.value = x0.value + e.translationX;
      ty.value = y0.value + e.translationY;
      limit();
    });
  const doble = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (k.value > 1.05) reset();
      else {
        k.value = withTiming(2.5);
        runOnJS(setZ)(true);
      }
    });
  const gesture = Gesture.Simultaneous(pinch, pan, doble);
  const estilo = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: k.value }] }));

  return (
    <GestureDetector gesture={gesture}>
      <View style={{ width: boxW, height: boxH, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ width, height, borderRadius: 24, backgroundColor: ratio ? 'transparent' : 'rgba(255,255,255,0.04)' }, estilo]}>
          <Image
            source={{ uri }}
            style={{ width, height, borderRadius: zoomed ? 0 : 24 }}
            contentFit="contain"
            cachePolicy="memory-disk"
            transition={150}
            onLoad={(e) => e.source.width && e.source.height && setRatio(e.source.width / e.source.height)}
            accessibilityIgnoresInvertColors
          />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

// Pantalla "Fotos" del local (estilo Pasito, con los colores de Camina): atrás y título arriba, la foto grande en el medio
// y las miniaturas abajo para saltar a cualquiera. Se desliza de lado entre fotos, se acerca con pellizco o doble toque,
// y se sale deslizando hacia abajo.
const THUMB = 84;
export function PhotoViewer({ photos, index, onIndex, onClose, title = 'Fotos' }: { photos: string[]; index: number; onIndex: (i: number) => void; onClose: () => void; title?: string }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [zoomed, setZoomed] = useState(false);
  const ref = useRef<FlatList<string>>(null);
  const thumbsRef = useRef<ScrollView>(null);
  const many = photos.length > 1;
  const top = Math.max(insets.top, 20) + 8;
  const header = 56;
  const bottom = (many ? THUMB + 28 : 24) + Math.max(insets.bottom, 12);
  const alto = Math.max(200, height - top - header - bottom - 12);
  const actual = Math.min(index, photos.length - 1);
  // Deslizar hacia abajo para salir: solo la foto sigue al dedo; la barra y las miniaturas se apagan.
  // Solo funciona sin zoom y no estorba al deslizar de lado entre fotos (un movimiento horizontal cancela este gesto).
  const dy = useSharedValue(0);
  const closing = useSharedValue(0);
  const cerrar = Gesture.Pan()
    .enabled(!zoomed)
    .activeOffsetY(14)
    .failOffsetX([-12, 12])
    .onUpdate((e) => {
      dy.value = Math.max(0, e.translationY);
    })
    .onEnd((e) => {
      if (dy.value > 110 || e.velocityY > 900) {
        closing.value = 1;
        dy.value = withTiming(height, { duration: 180 }, () => runOnJS(onClose)());
      }
    })
    // Si el gesto se corta (la lista se queda con el dedo, llega una llamada, etc.) la foto vuelve a su lugar.
    .onFinalize(() => {
      if (!closing.value) dy.value = withSpring(0, { damping: 20, stiffness: 220 });
    });
  const fondo = useAnimatedStyle(() => ({ opacity: Math.max(0.55, 1 - dy.value / 700) }));
  const barra = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - dy.value / 120) }));
  const contenido = useAnimatedStyle(() => ({ transform: [{ translateY: dy.value }, { scale: Math.max(0.85, 1 - dy.value / 2400) }] }));

  const irA = (i: number) => {
    ref.current?.scrollToIndex({ index: i, animated: true });
    onIndex(i);
  };
  // La miniatura elegida queda a la vista cuando se desliza la foto grande.
  useEffect(() => {
    if (!many) return;
    const x = actual * (THUMB + 10) - (width - THUMB) / 2 + 20;
    thumbsRef.current?.scrollTo({ x: Math.max(0, x), animated: true });
  }, [actual, many, width]);

  return (
    <GestureHandlerRootView style={[StyleSheet.absoluteFill, { zIndex: 10, elevation: 10 }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.dark.bg }, fondo]} />
      <Animated.View style={[{ zIndex: 2, paddingTop: top }, barra]}>
        <View style={{ height: header, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 }}>
          <Press onPress={onClose} hitSlop={8} className="rounded-full items-center justify-center" style={{ width: 44, height: 44, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' }} accessibilityRole="button" accessibilityLabel="Volver">
            <ChevronLeft size={20} color="#fff" />
          </Press>
          <Text accessibilityRole="header" style={{ color: '#fff', fontWeight: '800', fontSize: 20, letterSpacing: -0.3 }}>{title}</Text>
          {many ? (
            <View style={{ minWidth: 44, height: 30, paddingHorizontal: 10, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(98,240,182,0.14)' }}>
              <Text style={{ color: colors.mint, fontWeight: '800', fontSize: 13, fontVariant: ['tabular-nums'] }}>{actual + 1}/{photos.length}</Text>
            </View>
          ) : (
            <View style={{ width: 44 }} />
          )}
        </View>
      </Animated.View>
      <GestureDetector gesture={cerrar}>
        <Animated.View style={[{ flex: 1, paddingTop: 12 }, contenido]}>
          <FlatList
            ref={ref}
            data={photos}
            horizontal
            pagingEnabled
            scrollEnabled={!zoomed}
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={actual}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            keyExtractor={(u, i) => `${i}:${u}`}
            onMomentumScrollEnd={(e) => onIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
            style={{ flexGrow: 0 }}
            renderItem={({ item }) => <ZoomPhoto uri={item} width={width} height={alto} onZoomed={setZoomed} />}
          />
        </Animated.View>
      </GestureDetector>
      {many ? (
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom, 12) + 8 }, barra]}>
          <ScrollView ref={thumbsRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 10, alignItems: 'center' }}>
            {photos.map((u, i) => {
              const sel = i === actual;
              return (
                <Press
                  key={`${i}:${u}`}
                  onPress={() => irA(i)}
                  accessibilityRole="button"
                  accessibilityLabel={`Foto ${i + 1} de ${photos.length}`}
                  accessibilityState={{ selected: sel }}
                  style={{ width: THUMB, height: THUMB, borderRadius: 20, padding: 2, borderWidth: 2, borderColor: sel ? colors.mint : 'transparent', opacity: sel ? 1 : 0.55 }}
                >
                  <Image source={{ uri: u }} style={{ flex: 1, borderRadius: 16 }} contentFit="cover" cachePolicy="memory-disk" accessibilityIgnoresInvertColors />
                </Press>
              );
            })}
          </ScrollView>
        </Animated.View>
      ) : null}
    </GestureHandlerRootView>
  );
}
