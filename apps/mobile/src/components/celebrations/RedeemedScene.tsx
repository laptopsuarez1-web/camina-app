import { useEffect, useState, type ReactNode } from 'react';
import { View, type LayoutRectangle } from 'react-native';
import Animated, { FadeIn, FadeInDown, useAnimatedStyle } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { Coin } from '@/components/ui/Coin';
import { BusinessAvatar } from '@/components/CategoryAvatar';
import { Check, Clock, Gift, X } from '@/components/icons';
import { colors } from '@/theme/tokens';
import { buzz } from '@/lib/haptics';
import { CaminaRing, NightBackdrop, useRingTheme } from '@/components/celebrations/Ring';
import {
  Burst, GOLD, display, FlyingCoin, Reveal, Stage, Stamp, useBeat, usePalette, useTimeline,
} from '@/components/challenge/ChallengeCinematics';

// "¡Canje confirmado!" a pantalla completa. Es el momento más importante de Camina (los pasos se convierten en un premio),
// así que se festeja como los otros momentos grandes de la app, con el mismo kit:
//  1. Entra el ticket del canje (logo del local, premio y lo que costó).
//  2. Las monedas de Puntos salen del ticket y vuelan al aro, que se dibuja con el verde de Camina.
//  3. El aro se cierra: aparece el ✓ sobre la foto del premio, destello y confeti desde las esquinas.
//  4. Cae el sello CANJEADO sobre el ticket; abajo, el sello de la tarjeta y el bono de local nuevo.
// Tocar el fondo salta al final. Con "reducir movimiento" no hay vuelos ni confeti: todo aparece con un fundido.

export type RedeemedInfo = {
  benefitName: string;
  businessName: string;
  logoUrl?: string | null;
  category?: string | null;
  imageUrl?: string | null;
  cost: number; // 0 = premio gratis de la tarjeta
  at: Date;
  bonus?: number | null; // +Puntos por probar un local nuevo
  card?: { stamps: number; goal: number } | null; // tarjeta de fidelidad después de este canje
  usedCard?: boolean; // este canje fue el premio de la tarjeta
};

const RING = 188;
const PHOTO = 124;
const RING_AT = 520; // las monedas empiezan a volar
const RING_MS = 1150;
const CLOSE_AT = RING_AT + 120 + RING_MS; // el aro se cierra (≈ 1790 ms)

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

// Foto del premio dentro del aro (o el logo del local, o un regalo), con el ✓ que salta al cerrarse el aro.
function PrizeInRing({ info, tl }: { info: RedeemedInfo; tl: ReturnType<typeof useTimeline> }) {
  const th = useRingTheme();
  const check = useBeat(tl, CLOSE_AT, { spring: true });
  const photoPop = useBeat(tl, CLOSE_AT - 40, { duration: 420 });
  const checkStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, check.value * 2), transform: [{ scale: 0.2 + 0.8 * check.value }, { rotate: `${(1 - check.value) * -30}deg` }] }));
  // Latido de la foto cuando el aro se cierra.
  const photoStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.06 * Math.sin(Math.PI * photoPop.value) }] }));
  return (
    <Animated.View style={[{ width: PHOTO, height: PHOTO }, photoStyle]}>
      <View style={{ width: PHOTO, height: PHOTO, borderRadius: PHOTO / 2, overflow: 'hidden', backgroundColor: th.seat, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: th.dark ? 'rgba(255,255,255,0.14)' : '#FFFFFF' }}>
        {info.imageUrl ? (
          <Image source={{ uri: info.imageUrl }} contentFit="cover" cachePolicy="memory-disk" style={{ width: '100%', height: '100%' }} />
        ) : info.logoUrl ? (
          <BusinessAvatar logoUrl={info.logoUrl} category={info.category} size={PHOTO - 6} />
        ) : (
          <Gift size={46} color={th.dark ? colors.purpleSoft : colors.purple} />
        )}
      </View>
      <Animated.View style={[{ position: 'absolute', right: -4, bottom: -2, width: 44, height: 44, borderRadius: 22, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: th.edge }, checkStyle]}>
        <Check size={22} color={colors.mintDark} weight="bold" />
      </Animated.View>
    </Animated.View>
  );
}

// Fila de sellos de la tarjeta de fidelidad: el sello nuevo cae con resorte.
function CardStamps({ tl, stamps, goal, delay }: { tl: ReturnType<typeof useTimeline>; stamps: number; goal: number; delay: number }) {
  const p = usePalette();
  const k = useBeat(tl, delay, { spring: true });
  const fresh = useAnimatedStyle(() => ({ opacity: Math.min(1, k.value * 2), transform: [{ scale: 1.9 - 0.9 * k.value }] }));
  const n = Math.min(goal, 12);
  const filled = Math.min(stamps, n);
  return (
    <View style={{ flexDirection: 'row', gap: 5, justifyContent: 'center' }}>
      {Array.from({ length: n }, (_, i) => {
        const on = i < filled;
        const isNew = i === filled - 1;
        const dot = <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: on ? colors.mint : p.track, borderWidth: on ? 0 : 1, borderColor: p.dark ? 'rgba(255,255,255,0.12)' : 'rgba(91,49,163,0.15)' }} />;
        return isNew ? <Animated.View key={i} style={fresh}>{dot}</Animated.View> : <View key={i}>{dot}</View>;
      })}
    </View>
  );
}

export function RedeemedScene({ info, footer, onClose }: { info: RedeemedInfo; footer: ReactNode; onClose: () => void }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const tl = useTimeline(CLOSE_AT + 1300);
  const coins = info.cost > 0 ? Math.min(6, Math.max(3, Math.round(info.cost / 10))) : 0;

  // Dónde están el aro y la pastilla del costo, para que las monedas vuelen de una a la otra.
  const [ringBox, setRingBox] = useState<LayoutRectangle | null>(null);
  const [ticketBox, setTicketBox] = useState<LayoutRectangle | null>(null);
  const [chipBox, setChipBox] = useState<LayoutRectangle | null>(null);
  const flight = ringBox && ticketBox && chipBox
    ? {
        dx: ticketBox.x + 16 + chipBox.x + chipBox.width / 2 - (ringBox.x + ringBox.width / 2),
        dy: ticketBox.y + 16 + chipBox.y + chipBox.height / 2 - (ringBox.y + ringBox.height / 2),
      }
    : null;

  useEffect(() => {
    if (tl.reduced) { buzz.success(); return; }
    tl.at(CLOSE_AT, buzz.success);
    tl.at(CLOSE_AT + 560, buzz.medium);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const extras = !!info.bonus || !!info.card || !!info.usedCard;
  const cardDone = !!info.card && info.card.stamps >= info.card.goal;

  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      <Stage
        tl={tl}
        night
        announce={`Canje confirmado. ${info.benefitName} en ${info.businessName}.${info.cost > 0 ? ` Se descontaron ${info.cost} Puntos.` : ''}`}
        confetti={{ at: CLOSE_AT, palette: [colors.mint, GOLD, '#B7A6F0', colors.aqua, '#FFFFFF'] }}
      >
        <View style={{ alignSelf: 'stretch', alignItems: 'center' }}>
          <View onLayout={(e) => setRingBox(e.nativeEvent.layout)} style={{ alignItems: 'center', justifyContent: 'center' }}>
            <Reveal tl={tl} delay={120} pop from={0.7}>
              <CaminaRing tl={tl} delay={RING_AT + 120} size={RING} progress={1} duration={RING_MS} onClose={{ at: CLOSE_AT }}>
                <PrizeInRing info={info} tl={tl} />
              </CaminaRing>
            </Reveal>
            {/* Las monedas aterrizan en el centro del aro. */}
            {flight ? (
              <View pointerEvents="none" style={{ position: 'absolute', left: RING / 2, top: RING / 2 }}>
                {Array.from({ length: coins }, (_, i) => (
                  <FlyingCoin key={i} tl={tl} delay={RING_AT + i * 115} dx={flight.dx + (i - coins / 2) * 5} dy={flight.dy} size={22} onLand={buzz.selection} />
                ))}
              </View>
            ) : null}
            <Burst tl={tl} delay={CLOSE_AT} palette={[colors.mint, GOLD, '#FFFFFF']} count={16} radius={RING * 0.62} style={{ left: RING / 2, top: RING / 2 }} />
          </View>

          <Reveal tl={tl} delay={CLOSE_AT + 120} pop from={0.6} style={{ marginTop: 18 }}>
            <Text accessibilityRole="header" style={{ ...display(31), color: p.text, textAlign: 'center' }}>¡Canje confirmado!</Text>
          </Reveal>
          <Reveal tl={tl} delay={CLOSE_AT + 260} style={{ marginTop: 6, paddingHorizontal: 8 }}>
            <Text style={{ fontSize: 15, lineHeight: 21, color: p.muted, textAlign: 'center' }}>
              Disfruta tu premio en <Text style={{ fontWeight: '800', color: p.text }}>{info.businessName}</Text>
            </Text>
          </Reveal>

          {/* El ticket del canje. Entra primero: de aquí salen las monedas. */}
          <View onLayout={(e) => setTicketBox(e.nativeEvent.layout)} style={{ alignSelf: 'stretch', marginTop: 22 }}>
            <Reveal tl={tl} delay={260} dy={26}>
              <View style={{ borderRadius: 22, backgroundColor: p.glass, borderWidth: 1, borderColor: p.glassLine, padding: 16, overflow: 'hidden' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <BusinessAvatar logoUrl={info.logoUrl} category={info.category} size={44} />
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={2} style={{ fontSize: 16, fontWeight: '800', color: p.text, lineHeight: 20 }}>{info.benefitName}</Text>
                    <Text numberOfLines={1} style={{ fontSize: 13, color: p.muted, marginTop: 2 }}>{info.businessName}</Text>
                  </View>
                  <View onLayout={(e) => setChipBox(e.nativeEvent.layout)} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: p.dark ? 'rgba(98,240,182,0.12)' : 'rgba(31,122,102,0.10)' }}>
                    <Coin size={18} />
                    <Text style={{ fontSize: 14, fontWeight: '800', color: p.accent, fontVariant: ['tabular-nums'] }}>{info.cost > 0 ? `−${info.cost}` : 'Gratis'}</Text>
                  </View>
                </View>
                {/* Perforación del ticket. */}
                <View style={{ height: 22, justifyContent: 'center', marginVertical: 6 }}>
                  <View style={{ borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: p.dark ? 'rgba(255,255,255,0.16)' : 'rgba(91,49,163,0.2)' }} />
                  <View style={{ position: 'absolute', left: -27, width: 22, height: 22, borderRadius: 11, backgroundColor: p.dark ? '#1A1426' : '#EFE7FA' }} />
                  <View style={{ position: 'absolute', right: -27, width: 22, height: 22, borderRadius: 11, backgroundColor: p.dark ? '#1A1426' : '#EFE7FA' }} />
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 34 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Clock size={14} color={p.muted} />
                    <Text style={{ fontSize: 13, color: p.muted, fontVariant: ['tabular-nums'] }}>Hoy, {hhmm(info.at)}</Text>
                  </View>
                  <Stamp tl={tl} delay={CLOSE_AT + 560} rotate={-7}>
                    <View style={{ borderWidth: 2.5, borderColor: p.stamp, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 3, backgroundColor: p.dark ? 'rgba(98,240,182,0.12)' : 'rgba(98,240,182,0.22)' }}>
                      <Text style={{ ...display(15), color: p.stamp, letterSpacing: 1.6 }}>CANJEADO</Text>
                    </View>
                  </Stamp>
                </View>
              </View>
            </Reveal>
          </View>

          {extras ? (
            <Reveal tl={tl} delay={CLOSE_AT + 760} style={{ alignSelf: 'stretch', marginTop: 12, gap: 8 }}>
              {info.bonus ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 16, backgroundColor: p.dark ? 'rgba(226,179,60,0.14)' : '#FFF3D1' }}>
                  <Coin size={18} />
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: p.gold }}>+{info.bonus} Puntos por probar un local nuevo</Text>
                </View>
              ) : null}
              {info.usedCard ? (
                <Text style={{ fontSize: 13, fontWeight: '700', color: p.text, textAlign: 'center' }}>Usaste el premio de tu tarjeta: empieza una nueva.</Text>
              ) : info.card ? (
                <View style={{ alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, backgroundColor: p.dark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.55)' }}>
                  <CardStamps tl={tl} stamps={info.card.stamps} goal={info.card.goal} delay={CLOSE_AT + 900} />
                  <Text style={{ fontSize: 13, fontWeight: '700', color: p.text, textAlign: 'center' }}>
                    {cardDone ? '¡Completaste tu tarjeta! Elige tu premio en Puntos.' : `Sumaste un sello: ${info.card.stamps} de ${info.card.goal}`}
                  </Text>
                </View>
              ) : null}
            </Reveal>
          ) : null}

          <Reveal tl={tl} delay={CLOSE_AT + 1000} dy={18} style={{ alignSelf: 'stretch', marginTop: 22 }}>
            {footer}
          </Reveal>
        </View>
      </Stage>
      <Press
        accessibilityRole="button"
        accessibilityLabel="Cerrar"
        hitSlop={10}
        onPress={onClose}
        style={{ position: 'absolute', top: insets.top + 10, right: 16, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: p.glass, borderWidth: 1, borderColor: p.glassLine }}
      >
        <X size={16} color={p.text} weight="bold" />
      </Press>
    </View>
  );
}

// Los pasos que siguen (reseña en Google, historia de Instagram) en el mismo fondo, con el ticket chiquito arriba
// para no perder el hilo de lo que se canjeó.
export function RedeemedStepScreen({ info, children, onClose }: { info: RedeemedInfo; children: ReactNode; onClose: () => void }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      <NightBackdrop glowTop={0.22} />
      <View style={{ flex: 1, paddingTop: insets.top + 60, paddingBottom: insets.bottom + 18, paddingHorizontal: 22, justifyContent: 'center' }}>
        <Animated.View entering={FadeIn.duration(300)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'center', marginBottom: 18, paddingLeft: 6, paddingRight: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: p.glass, borderWidth: 1, borderColor: p.glassLine }}>
          <View style={{ width: 30, height: 30, borderRadius: 15, overflow: 'hidden' }}>
            {info.imageUrl ? <Image source={{ uri: info.imageUrl }} contentFit="cover" style={{ width: 30, height: 30 }} /> : <BusinessAvatar logoUrl={info.logoUrl} category={info.category} size={30} />}
          </View>
          <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', marginLeft: -16, marginTop: 16 }}>
            <Check size={11} color={colors.mintDark} weight="bold" />
          </View>
          <View style={{ maxWidth: 240 }}>
            <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '800', color: p.text }}>{info.benefitName}</Text>
            <Text numberOfLines={1} style={{ fontSize: 11.5, fontWeight: '700', color: p.accent }}>Canje confirmado · {info.businessName}</Text>
          </View>
        </Animated.View>
        <Animated.View entering={FadeInDown.duration(380)}>{children}</Animated.View>
      </View>
      <Press
        accessibilityRole="button"
        accessibilityLabel="Cerrar"
        hitSlop={10}
        onPress={onClose}
        style={{ position: 'absolute', top: insets.top + 10, right: 16, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: p.glass, borderWidth: 1, borderColor: p.glassLine }}
      >
        <X size={16} color={p.text} weight="bold" />
      </Press>
    </View>
  );
}
