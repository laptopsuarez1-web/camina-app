import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useAnimatedStyle } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { Coin } from '@/components/ui/Coin';
import { BaifoMascot } from '@/components/ui/BaifoMascot';
import { BusinessAvatar } from '@/components/CategoryAvatar';
import { Check, X } from '@/components/icons';
import { colors } from '@/theme/tokens';
import { buzz } from '@/lib/haptics';
import {
  display, Reveal, useBeat, usePalette, useTimeline, type Timeline,
} from '@/components/challenge/ChallengeCinematics';

// "¡Canje confirmado!" como hoja sobre la ficha del local (no saca a la persona del local), con Baifo festejando:
// Baifo salta desde abajo, aparece el título, el premio canjeado (foto, local, hora y lo que costó) y el bono de local nuevo.
// Sin confeti, brillos ni tarjeta de fidelidad. Después siguen la reseña en Google y la historia de Instagram.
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
};

const BAIFO_H = 150;
const BAIFO_AT = 160;
const POP_AT = 420; // destello, confeti y ✓
const EXTRAS_AT = 900;

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

// Baifo salta desde abajo con su propio saltito de festejo.
function BaifoHero({ tl }: { tl: Timeline }) {
  const jump = useBeat(tl, BAIFO_AT, { spring: true });
  const jumpStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, jump.value * 2), transform: [{ translateY: (1 - jump.value) * 70 }, { scale: 0.55 + 0.45 * jump.value }] }));
  return (
    <View style={{ height: BAIFO_H + 20, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'flex-end' }}>
      <Animated.View style={[{ transformOrigin: 'bottom' }, jumpStyle]}>
        <BaifoMascot pose="festeja" height={BAIFO_H} />
      </Animated.View>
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

  useEffect(() => {
    if (tl.reduced) { buzz.success(); return; }
    tl.at(POP_AT, buzz.success);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  return (
    <SheetFrame onClose={onClose}>
      <View accessibilityViewIsModal style={{ paddingHorizontal: 22 }}>
        <Press accessible={false} feedback="none" onPress={() => tl.playing && tl.skip()} style={{ alignItems: 'center' }}>
          <BaifoHero tl={tl} />
          <Reveal tl={tl} delay={POP_AT + 40} pop from={0.6} style={{ marginTop: 10 }}>
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={{ ...display(30), color: p.text, textAlign: 'center' }}>¡Canje confirmado!</Text>
          </Reveal>
          <Reveal tl={tl} delay={POP_AT + 180} style={{ marginTop: 4, paddingHorizontal: 8 }}>
            <Text style={{ fontSize: 15, lineHeight: 21, color: p.muted, textAlign: 'center' }}>
              <Text style={{ fontWeight: '800', color: p.text }}>{info.businessName}</Text> ya te entregó tu premio.
            </Text>
          </Reveal>
        </Press>

        {/* El premio canjeado: foto, local, hora y lo que costó. */}
        <Reveal tl={tl} delay={POP_AT + 300} dy={22} style={{ alignSelf: 'stretch', marginTop: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, backgroundColor: p.dark ? 'rgba(255,255,255,0.05)' : '#F6F1FD', borderWidth: 1, borderColor: p.dark ? 'rgba(255,255,255,0.08)' : 'rgba(91,49,163,0.08)', padding: 14 }}>
            <PrizeThumb info={info} size={52} />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={2} style={{ fontSize: 15.5, fontWeight: '800', color: p.text, lineHeight: 20 }}>{info.benefitName}</Text>
              <Text numberOfLines={1} style={{ fontSize: 13, color: p.muted, marginTop: 2, fontVariant: ['tabular-nums'] }}>{info.businessName} · Hoy, {hhmm(info.at)}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: p.dark ? 'rgba(98,240,182,0.12)' : 'rgba(31,122,102,0.10)' }}>
              <Coin size={18} />
              <Text style={{ fontSize: 14, fontWeight: '800', color: p.accent, fontVariant: ['tabular-nums'] }}>{info.cost > 0 ? `−${info.cost}` : 'Gratis'}</Text>
            </View>
          </View>
        </Reveal>

        {info.bonus ? (
          <Reveal tl={tl} delay={EXTRAS_AT} style={{ alignSelf: 'stretch', marginTop: 10, gap: 8 }}>
            {info.bonus ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 16, backgroundColor: p.dark ? 'rgba(226,179,60,0.14)' : '#FFF3D1' }}>
                <Coin size={18} />
                <Text style={{ fontSize: 13.5, fontWeight: '800', color: p.gold }}>+{info.bonus} Puntos por probar un local nuevo</Text>
              </View>
            ) : null}
          </Reveal>
        ) : null}

        <Reveal tl={tl} delay={EXTRAS_AT + 200} dy={16} style={{ alignSelf: 'stretch', marginTop: 18 }}>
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
