import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { Coin } from '@/components/ui/Coin';
import { BaifoMascot } from '@/components/ui/BaifoMascot';
import { BusinessAvatar } from '@/components/CategoryAvatar';
import { Check, Clock, X } from '@/components/icons';
import { colors } from '@/theme/tokens';
import { buzz } from '@/lib/haptics';
import {
  Burst, Confetti, GOLD, display, Reveal, Stamp, useBeat, usePalette, useTimeline, type Timeline,
} from '@/components/challenge/ChallengeCinematics';

// "¡Canje confirmado!" como hoja sobre la ficha del local (no saca a la persona del local), con Baifo festejando:
//  1. Sube la hoja y Baifo salta desde abajo con un brillo verde detrás.
//  2. Destello y confeti; aparece el ✓ junto a Baifo.
//  3. Entra el ticket del canje (foto del premio, lo que costó) y cae el sello CANJEADO.
//  4. Abajo, el bono de local nuevo y el sello de la tarjeta.
// Tocar arriba salta al final. Con "reducir movimiento" todo aparece con un fundido.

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

const BAIFO_H = 150;
const BAIFO_AT = 160;
const POP_AT = 420; // destello, confeti y ✓
const STAMP_AT = 1050;

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

// Brillo verde que respira detrás de Baifo.
function Glow({ tl, dark }: { tl: Timeline; dark: boolean }) {
  const k = useBeat(tl, BAIFO_AT, { duration: 600 });
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (tl.reduced) return;
    pulse.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const a = useAnimatedStyle(() => ({ opacity: k.value * (0.75 + 0.25 * pulse.value), transform: [{ scale: (0.6 + 0.4 * k.value) * (1 + 0.05 * pulse.value) }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: 260, height: 260 }, a]}>
      <Svg width={260} height={260}>
        <Defs>
          <RadialGradient id="redeemGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.mint} stopOpacity={dark ? 0.42 : 0.55} />
            <Stop offset="0.55" stopColor={colors.mint} stopOpacity={dark ? 0.14 : 0.2} />
            <Stop offset="1" stopColor={colors.mint} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={130} cy={130} r={130} fill="url(#redeemGlow)" />
      </Svg>
    </Animated.View>
  );
}

// Destellitos ✦ alrededor de Baifo que titilan.
const SPARKS = [
  { x: -104, y: 18, s: 20, c: GOLD, d: POP_AT + 60 },
  { x: 92, y: 4, s: 16, c: colors.mint, d: POP_AT + 140 },
  { x: -88, y: 112, s: 14, c: colors.mint, d: POP_AT + 220 },
  { x: 100, y: 104, s: 20, c: GOLD, d: POP_AT + 300 },
  { x: -40, y: -6, s: 11, c: '#FFFFFF', d: POP_AT + 380 },
  { x: 52, y: 150, s: 12, c: '#B7A6F0', d: POP_AT + 460 },
];
function Spark({ tl, x, y, s, c, d, i }: { tl: Timeline; x: number; y: number; s: number; c: string; d: number; i: number }) {
  const k = useBeat(tl, d, { spring: true });
  const tw = useSharedValue(0);
  useEffect(() => {
    if (tl.reduced) return;
    tw.value = withRepeat(withTiming(1, { duration: 900 + i * 170, easing: Easing.inOut(Easing.sin) }), -1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const a = useAnimatedStyle(() => ({ opacity: Math.min(1, k.value * 1.5) * (0.55 + 0.45 * tw.value), transform: [{ scale: k.value * (0.8 + 0.3 * tw.value) }, { rotate: `${tw.value * 25}deg` }] }));
  return (
    <Animated.Text allowFontScaling={false} style={[{ position: 'absolute', left: '50%', marginLeft: x - s / 2, top: y, fontSize: s, color: c }, a]}>✦</Animated.Text>
  );
}

// Baifo salta desde abajo (con su propio saltito de festejo) y el ✓ aparece a su lado.
function BaifoHero({ tl, dark }: { tl: Timeline; dark: boolean }) {
  const jump = useBeat(tl, BAIFO_AT, { spring: true });
  const check = useBeat(tl, POP_AT, { spring: true });
  const jumpStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, jump.value * 2), transform: [{ translateY: (1 - jump.value) * 70 }, { scale: 0.55 + 0.45 * jump.value }] }));
  const checkStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, check.value * 2), transform: [{ scale: 0.2 + 0.8 * check.value }, { rotate: `${(1 - check.value) * -35}deg` }] }));
  return (
    <View style={{ height: BAIFO_H + 28, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'flex-end' }}>
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Glow tl={tl} dark={dark} />
      </View>
      {SPARKS.map((sp, i) => <Spark key={i} tl={tl} i={i} {...sp} />)}
      <Burst tl={tl} delay={POP_AT} palette={[colors.mint, GOLD, '#FFFFFF', '#B7A6F0']} count={18} radius={120} style={{ left: '50%', top: (BAIFO_H + 28) / 2 }} />
      <Animated.View style={[{ transformOrigin: 'bottom' }, jumpStyle]}>
        <BaifoMascot pose="festeja" height={BAIFO_H} />
        <Animated.View style={[{ position: 'absolute', right: -22, bottom: 8, width: 44, height: 44, borderRadius: 22, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: dark ? colors.dark.card : colors.light.card }, checkStyle]}>
          <Check size={22} color={colors.mintDark} weight="bold" />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

// Fila de sellos de la tarjeta de fidelidad: el sello nuevo cae con resorte.
function CardStamps({ tl, stamps, goal, delay }: { tl: Timeline; stamps: number; goal: number; delay: number }) {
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

function PrizeThumb({ info, size }: { info: RedeemedInfo; size: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, overflow: 'hidden' }}>
      {info.imageUrl
        ? <Image source={{ uri: info.imageUrl }} contentFit="cover" cachePolicy="memory-disk" style={{ width: size, height: size }} />
        : <BusinessAvatar logoUrl={info.logoUrl} category={info.category} size={size} />}
    </View>
  );
}

// Marco de hoja: fondo oscurecido arriba (se sigue viendo la ficha del local) y la hoja desde abajo.
function SheetFrame({ children, onClose, overlay }: { children: ReactNode; onClose: () => void; overlay?: ReactNode }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(12,6,22,0.6)' }}>
      <View className="rounded-t-[32px] bg-card-light dark:bg-card-dark" style={{ overflow: 'hidden', paddingBottom: insets.bottom + 18 }}>
        {/* Luz verde suave de arriba: el momento es de festejo. */}
        <LinearGradient pointerEvents="none" colors={p.dark ? ['rgba(98,240,182,0.16)', 'rgba(98,240,182,0)'] : ['rgba(98,240,182,0.26)', 'rgba(98,240,182,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 260 }} />
        <View className="w-9 h-1.5 rounded-full self-center bg-line-light dark:bg-line-dark" style={{ marginTop: 10 }} />
        {children}
        <Press
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          hitSlop={10}
          onPress={onClose}
          style={{ position: 'absolute', top: 16, right: 16, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: p.dark ? 'rgba(255,255,255,0.08)' : 'rgba(91,49,163,0.08)' }}
        >
          <X size={15} color={p.text} weight="bold" />
        </Press>
      </View>
      {overlay}
    </View>
  );
}

export function RedeemedScene({ info, footer, onClose }: { info: RedeemedInfo; footer: ReactNode; onClose: () => void }) {
  const p = usePalette();
  const tl = useTimeline(2600);
  const sheetBg = p.dark ? colors.dark.card : colors.light.card;

  useEffect(() => {
    if (tl.reduced) { buzz.success(); return; }
    tl.at(POP_AT, buzz.success);
    tl.at(STAMP_AT, buzz.medium);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const extras = !!info.bonus || !!info.card || !!info.usedCard;
  const cardDone = !!info.card && info.card.stamps >= info.card.goal;

  return (
    <SheetFrame
      onClose={onClose}
      overlay={<View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}><Confetti tl={tl} delay={POP_AT} palette={[colors.mint, GOLD, '#B7A6F0', colors.aqua, '#FFFFFF']} count={56} /></View>}
    >
      <View accessibilityViewIsModal style={{ paddingHorizontal: 22 }}>
        <Press accessible={false} feedback="none" onPress={() => tl.playing && tl.skip()} style={{ alignItems: 'center' }}>
          <BaifoHero tl={tl} dark={p.dark} />
          <Reveal tl={tl} delay={POP_AT + 40} pop from={0.6} style={{ marginTop: 10 }}>
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={{ ...display(30), color: p.text, textAlign: 'center' }}>¡Canje confirmado!</Text>
          </Reveal>
          <Reveal tl={tl} delay={POP_AT + 180} style={{ marginTop: 4, paddingHorizontal: 8 }}>
            <Text style={{ fontSize: 15, lineHeight: 21, color: p.muted, textAlign: 'center' }}>
              <Text style={{ fontWeight: '800', color: p.text }}>{info.businessName}</Text> ya te entregó tu premio.
            </Text>
          </Reveal>
        </Press>

        {/* Ticket del canje: foto del premio, lo que costó y el sello CANJEADO. */}
        <Reveal tl={tl} delay={POP_AT + 300} dy={22} style={{ alignSelf: 'stretch', marginTop: 18 }}>
          <View style={{ borderRadius: 22, backgroundColor: p.dark ? 'rgba(255,255,255,0.05)' : '#F6F1FD', borderWidth: 1, borderColor: p.dark ? 'rgba(255,255,255,0.08)' : 'rgba(91,49,163,0.08)', padding: 14, overflow: 'hidden' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <PrizeThumb info={info} size={50} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={2} style={{ fontSize: 15.5, fontWeight: '800', color: p.text, lineHeight: 20 }}>{info.benefitName}</Text>
                <Text numberOfLines={1} style={{ fontSize: 13, color: p.muted, marginTop: 2 }}>{info.businessName}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: p.dark ? 'rgba(98,240,182,0.12)' : 'rgba(31,122,102,0.10)' }}>
                <Coin size={18} />
                <Text style={{ fontSize: 14, fontWeight: '800', color: p.accent, fontVariant: ['tabular-nums'] }}>{info.cost > 0 ? `−${info.cost}` : 'Gratis'}</Text>
              </View>
            </View>
            <View style={{ height: 20, justifyContent: 'center', marginVertical: 6 }}>
              <View style={{ borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: p.dark ? 'rgba(255,255,255,0.14)' : 'rgba(91,49,163,0.18)' }} />
              <View style={{ position: 'absolute', left: -25, width: 20, height: 20, borderRadius: 10, backgroundColor: sheetBg }} />
              <View style={{ position: 'absolute', right: -25, width: 20, height: 20, borderRadius: 10, backgroundColor: sheetBg }} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Clock size={14} color={p.muted} />
                <Text style={{ fontSize: 13, color: p.muted, fontVariant: ['tabular-nums'] }}>Hoy, {hhmm(info.at)}</Text>
              </View>
              <Stamp tl={tl} delay={STAMP_AT} rotate={-7}>
                <View style={{ borderWidth: 2.5, borderColor: p.stamp, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 3, backgroundColor: p.dark ? 'rgba(98,240,182,0.12)' : 'rgba(98,240,182,0.22)' }}>
                  <Text style={{ ...display(15), color: p.stamp, letterSpacing: 1.6 }}>CANJEADO</Text>
                </View>
              </Stamp>
            </View>
          </View>
        </Reveal>

        {extras ? (
          <Reveal tl={tl} delay={STAMP_AT + 180} style={{ alignSelf: 'stretch', marginTop: 10, gap: 8 }}>
            {info.bonus ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 16, backgroundColor: p.dark ? 'rgba(226,179,60,0.14)' : '#FFF3D1' }}>
                <Coin size={18} />
                <Text style={{ fontSize: 13.5, fontWeight: '800', color: p.gold }}>+{info.bonus} Puntos por probar un local nuevo</Text>
              </View>
            ) : null}
            {info.usedCard ? (
              <Text style={{ fontSize: 13, fontWeight: '700', color: p.text, textAlign: 'center' }}>Usaste el premio de tu tarjeta: empieza una nueva.</Text>
            ) : info.card ? (
              <View style={{ alignItems: 'center', gap: 8, paddingVertical: 11, paddingHorizontal: 14, borderRadius: 16, backgroundColor: p.dark ? 'rgba(255,255,255,0.04)' : '#F6F1FD' }}>
                <CardStamps tl={tl} stamps={info.card.stamps} goal={info.card.goal} delay={STAMP_AT + 320} />
                <Text style={{ fontSize: 13, fontWeight: '700', color: p.text, textAlign: 'center' }}>
                  {cardDone ? '¡Completaste tu tarjeta! Elige tu premio en Puntos.' : `Sumaste un sello: ${info.card.stamps} de ${info.card.goal}`}
                </Text>
              </View>
            ) : null}
          </Reveal>
        ) : null}

        <Reveal tl={tl} delay={STAMP_AT + 380} dy={16} style={{ alignSelf: 'stretch', marginTop: 18 }}>
          {footer}
        </Reveal>
      </View>
    </SheetFrame>
  );
}

// Los pasos que siguen (reseña en Google, historia de Instagram) en la misma hoja, con el premio chiquito arriba.
export function RedeemedStepScreen({ info, children, onClose }: { info: RedeemedInfo; children: ReactNode; onClose: () => void }) {
  const p = usePalette();
  return (
    <SheetFrame onClose={onClose}>
      <View style={{ paddingHorizontal: 22, paddingTop: 14 }}>
        <Animated.View entering={FadeIn.duration(300)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18, paddingRight: 44 }}>
          <View>
            <PrizeThumb info={info} size={40} />
            <View style={{ position: 'absolute', right: -5, bottom: -5, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: p.dark ? colors.dark.card : colors.light.card }}>
              <Check size={11} color={colors.mintDark} weight="bold" />
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '800', color: p.text }}>{info.benefitName}</Text>
            <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '700', color: p.accent }}>Canje confirmado · {info.businessName}</Text>
          </View>
        </Animated.View>
        <Animated.View entering={FadeInDown.duration(380)}>{children}</Animated.View>
      </View>
    </SheetFrame>
  );
}
