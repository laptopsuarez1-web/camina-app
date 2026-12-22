// Banner de Inicio: lo que hoy vale la pena ver (Pasos dobles, anuncios, la Ruta, el Aguinaldo, Instagram) en un solo
// lugar que se desliza, en vez de una tarjeta debajo de otra. Pasa solo cada 5 s y se queda quieto apenas lo tocan.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, ScrollView, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { BoostHomeCard, pickHomeBoost } from '@/components/boost/BoostCards';
import { useBoostSheet } from '@/components/boost/BoostSlots';
import { InstagramCard } from '@/components/home/InstagramCard';
import { AdBanner } from '@/components/promos/PromoCards';
import { RutaHomeCard } from '@/components/ruta/RutaEventCard';
import { AguinaldoCard, useAguinaldo } from '@/components/season/AguinaldoCard';
import { useBoostPlaces, useOpenBoost } from '@/hooks/useBoosts';
import { usePromotions } from '@/hooks/usePromotions';
import type { RutaState } from '@/hooks/useRuta';
import { useThemeColors } from '@/theme/useThemeColors';

const EVERY_MS = 5000;
const REST_MS = 12000; // después de tocarlo

export function HomeBanner({ ruta }: { ruta: RutaState | null | undefined }) {
  const { data: places } = useBoostPlaces();
  const { data: session } = useOpenBoost();
  const { data: promos } = usePromotions();
  const aguinaldo = useAguinaldo();
  const { setOpen, modal } = useBoostSheet();
  const place = pickHomeBoost(places, session);
  const ads = (promos ?? []).filter((p) => p.kind === 'publicidad' && p.cta_url).slice(0, 2);

  const slides: { key: string; node: ReactNode }[] = [];
  if (place) slides.push({ key: 'x2', node: <BoostHomeCard place={place} session={session ?? null} onOpen={() => setOpen(place)} onStart={() => setOpen(place)} /> });
  for (const ad of ads) slides.push({ key: ad.id, node: <View className="mx-5 mb-4"><AdBanner p={ad} height={176} /></View> });
  if (ruta && ruta.eligible_count >= 3) {
    slides.push({ key: 'ruta', node: <RutaHomeCard state={ruta} onOpen={() => router.push('/(tabs)/ruta')} onParticipate={() => router.push({ pathname: '/(tabs)/ruta', params: { unirme: '1' } })} /> });
  }
  if (aguinaldo) slides.push({ key: 'aguinaldo', node: <AguinaldoCard /> });
  slides.push({ key: 'instagram', node: <InstagramCard /> });

  return (
    <>
      <Pager slides={slides} />
      {modal}
    </>
  );
}

function Pager({ slides }: { slides: { key: string; node: ReactNode }[] }) {
  const { width } = useWindowDimensions();
  const t = useThemeColors();
  const reduced = useReducedMotion();
  const ref = useRef<ScrollView>(null);
  const at = useRef(0);
  const restUntil = useRef(0);
  const [page, setPage] = useState(0);
  const count = slides.length;

  // Al final va una copia de la primera: así la vuelta sigue hacia adelante y no retrocede por todas.
  const loop = count > 1 ? [...slides, { key: 'vuelta', node: slides[0].node }] : slides;

  // Se lee en cada scroll y no al terminar: Android y web no siempre avisan el final cuando la mueve la app.
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    let i = Math.max(0, Math.round(x / width));
    if (count > 1 && x >= count * width - 1) {
      i = 0;
      ref.current?.scrollTo({ x: 0, animated: false });
    }
    at.current = i;
    setPage(i % count);
  };

  // Si desaparece una tarjeta (terminó un evento), se vuelve a la primera en vez de quedar en un hueco.
  useEffect(() => {
    if (at.current >= count) ref.current?.scrollTo({ x: 0, animated: false });
  }, [count]);

  useFocusEffect(useCallback(() => {
    if (reduced || count < 2) return;
    let reader = false;
    if (Platform.OS !== 'web') AccessibilityInfo.isScreenReaderEnabled().then((on) => { reader = on; }).catch(() => {});
    const id = setInterval(() => {
      if (reader || Date.now() < restUntil.current) return;
      ref.current?.scrollTo({ x: (at.current + 1) * width, animated: true });
    }, EVERY_MS);
    return () => clearInterval(id);
  }, [reduced, count, width]));

  const rest = () => { restUntil.current = Date.now() + REST_MS; };

  return (
    <View style={{ marginBottom: 16 }}>
      <ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        scrollEnabled={count > 1}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        onTouchStart={rest}
        onScrollBeginDrag={rest}
        onScroll={onScroll}
        scrollEventThrottle={32}
      >
        {loop.map((s, i) => (
          <View key={s.key} style={{ width, height: 176 }} accessibilityElementsHidden={i === count} importantForAccessibility={i === count ? 'no-hide-descendants' : 'auto'}>
            {s.node}
          </View>
        ))}
      </ScrollView>
      {count > 1 ? (
        <View pointerEvents="none" style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 }}>
          {slides.map((s, i) => (
            <View key={s.key} style={{ width: i === page ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === page ? '#62F0B6' : t.line }} />
          ))}
        </View>
      ) : null}
    </View>
  );
}
