import { useEffect } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient as SvgLinear, Path, Rect, Stop } from 'react-native-svg';
import { Text } from '@/components/ui/Text';
import { useSeason } from '@/hooks/useSeason';
import { localDay } from '@/lib/format';
import { DAILY_POINTS_CAP, POINTS_PER_STEP_UNIT } from '@/constants/business-rules';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fecha = (iso: string) => `${Number(iso.slice(8, 10))} de ${MESES[Number(iso.slice(5, 7)) - 1]}`;
const diasEntre = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);

// Caja de regalo dibujada: caja con brillo, tapa, cinta dorada con moño y lunares.
export function GiftIcon({ size = 44 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <SvgLinear id="gift-b" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FF6B70" />
          <Stop offset="1" stopColor="#A8172E" />
        </SvgLinear>
        <SvgLinear id="gift-l" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FF8A8E" />
          <Stop offset="1" stopColor="#E0404C" />
        </SvgLinear>
        <SvgLinear id="gift-r" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFF1B8" />
          <Stop offset="0.55" stopColor="#F2C14E" />
          <Stop offset="1" stopColor="#C88A1E" />
        </SvgLinear>
      </Defs>
      <Rect x={8} y={21} width={32} height={23} rx={4} fill="url(#gift-b)" />
      <Circle cx={14} cy={29} r={1.6} fill="#FFD0D3" opacity={0.55} />
      <Circle cx={34} cy={36} r={1.6} fill="#FFD0D3" opacity={0.55} />
      <Circle cx={15} cy={39} r={1.3} fill="#FFD0D3" opacity={0.45} />
      <Circle cx={33} cy={27} r={1.3} fill="#FFD0D3" opacity={0.45} />
      <Rect x={8} y={24} width={32} height={3} fill="#000" opacity={0.16} />
      <Rect x={5} y={15} width={38} height={9} rx={3.5} fill="url(#gift-l)" />
      <Rect x={7} y={16.2} width={34} height={2.2} rx={1.1} fill="#fff" opacity={0.25} />
      <Rect x={21} y={15} width={6} height={29} fill="url(#gift-r)" />
      <Path d="M24 15 C 17 4 7 7 11 13 C 13.5 16.5 20 15.6 24 15 Z" fill="url(#gift-r)" />
      <Path d="M24 15 C 31 4 41 7 37 13 C 34.5 16.5 28 15.6 24 15 Z" fill="url(#gift-r)" />
      <Path d="M23 15 C 19 9 13 9.5 13.5 12" stroke="#B7841F" strokeWidth={1} fill="none" opacity={0.6} />
      <Path d="M25 15 C 29 9 35 9.5 34.5 12" stroke="#B7841F" strokeWidth={1} fill="none" opacity={0.6} />
      <Circle cx={24} cy={15} r={3.2} fill="#F2C14E" />
      <Circle cx={23} cy={14} r={1.1} fill="#FFF6D6" />
    </Svg>
  );
}

// El regalo se mueve solo cada tanto (como si algo saltara adentro) y le salen chispitas doradas.
function AnimatedGift({ size, still }: { size: number; still: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    const wob = (deg: number, ms: number) => withTiming(deg, { duration: ms, easing: Easing.inOut(Easing.sin) });
    t.value = withRepeat(withSequence(withDelay(2400, wob(-9, 110)), wob(8, 120), wob(-6, 110), wob(4, 100), wob(0, 120)), -1, false);
    return () => cancelAnimation(t);
  }, [t, still]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.abs(t.value) * 0.35 }, { rotate: `${t.value}deg` }] }));
  return (
    <View style={{ width: size + 12, height: size + 12, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={st}>
        <GiftIcon size={size} />
      </Animated.View>
      {still ? null : (
        <>
          <Sparkle x={2} y={4} size={9} delay={0} />
          <Sparkle x={size + 2} y={10} size={7} delay={700} />
          <Sparkle x={size - 2} y={size + 2} size={6} delay={1400} />
        </>
      )}
    </View>
  );
}

function Sparkle({ x, y, size, delay }: { x: number; y: number; size: number; delay: number }) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 380 }), withTiming(0, { duration: 520 }), withDelay(1300, withTiming(0, { duration: 0 }))), -1, false));
    return () => cancelAnimation(v);
  }, [v, delay]);
  const st = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ scale: 0.4 + v.value * 0.7 }, { rotate: `${v.value * 45}deg` }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2 }, st]}>
      <Svg width={size} height={size} viewBox="0 0 10 10">
        <Path d="M5 0 L6 4 L10 5 L6 6 L5 10 L4 6 L0 5 L4 4 Z" fill="#FFE29A" />
      </Svg>
    </Animated.View>
  );
}

// Guirnalda de luces que cuelga del borde de arriba de la tarjeta: el cable es fijo y los focos titilan de a uno.
const BULBS = ['#FF5D6A', '#FFD166', '#62F0B6', '#8FB8FF', '#FF9AD1'];
const N_BULBS = 13;
function LightsString({ still }: { still: boolean }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 22 }}>
      <Svg width="100%" height={18} viewBox="0 0 260 18" preserveAspectRatio="none" style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
        <Path d="M0 2 Q 10 9 20 4 T 40 4 T 60 4 T 80 4 T 100 4 T 120 4 T 140 4 T 160 4 T 180 4 T 200 4 T 220 4 T 240 4 T 260 2" stroke="#F4D58D" strokeOpacity={0.5} strokeWidth={1.2} fill="none" />
      </Svg>
      {Array.from({ length: N_BULBS }, (_, i) => (
        <Bulb key={i} left={`${((10 + i * 20) / 260) * 100}%`} color={BULBS[i % BULBS.length]} delay={(i * 7) % N_BULBS * 160} still={still} />
      ))}
    </View>
  );
}

function Bulb({ left, color, delay, still }: { left: `${number}%`; color: string; delay: number; still: boolean }) {
  const v = useSharedValue(still ? 1 : 0.45);
  useEffect(() => {
    if (still) return;
    v.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 450 }), withTiming(0.4, { duration: 1100 })), -1, false));
    return () => cancelAnimation(v);
  }, [v, delay, still]);
  const glow = useAnimatedStyle(() => ({ opacity: v.value * 0.55, transform: [{ scale: 0.7 + v.value * 0.5 }] }));
  const core = useAnimatedStyle(() => ({ opacity: 0.55 + v.value * 0.45 }));
  return (
    <View style={{ position: 'absolute', left, top: 3, width: 0, alignItems: 'center' }}>
      <View style={{ width: 3, height: 3, borderRadius: 1, backgroundColor: '#7A6A4A' }} />
      <View style={{ width: 16, height: 16, marginTop: -4, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ position: 'absolute', width: 16, height: 16, borderRadius: 8, backgroundColor: color }, glow]} />
        <Animated.View style={[{ width: 6, height: 8, borderRadius: 3.5, backgroundColor: color }, core]} />
      </View>
    </View>
  );
}

// El "x2" del día late suave.
function PulseX2() {
  const v = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    v.value = withRepeat(withSequence(withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 900 })), -1, false);
    return () => cancelAnimation(v);
  }, [v, reduced]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: 1 + v.value * 0.08 }] }));
  return (
    <Animated.View style={st}>
      <Text style={{ color: '#3B1450', fontSize: 21, fontWeight: '900' }}>x2</Text>
    </Animated.View>
  );
}

// "Aguinaldo de Camina": un día doble para todos (el 25 de diciembre). La fecha la pone el servidor (migración 0172).
// null cuando no hay o ya pasó: el banner de Inicio no le guarda lugar.
export function useAguinaldo() {
  const { data: season } = useSeason();
  const dd = season?.double_day;
  if (!dd) return null;
  const faltan = diasEntre(localDay(), dd.day);
  if (faltan < 0) return null;
  return { label: dd.label, day: dd.day, faltan, today: dd.today || faltan === 0 };
}

// Tarjeta del banner de Inicio (misma altura que las demás). Antes del día avisa cuánto falta; el mismo día dice que hoy
// los pasos valen el doble.
export function AguinaldoCard() {
  const dd = useAguinaldo();
  const reduced = useReducedMotion();
  if (!dd) return null;
  const { today, faltan } = dd;
  const per = (POINTS_PER_STEP_UNIT / 2).toLocaleString('es-BO');
  return (
    <View
      accessible
      accessibilityLabel={`${today ? `Hoy es el ${dd.label}: tus pasos valen el doble` : `${dd.label}: el ${fecha(dd.day)} tus pasos valen el doble`}. Para todos: 1 Punto cada ${per} pasos, hasta ${DAILY_POINTS_CAP * 2}.`}
      style={{ height: 176, marginHorizontal: 20, borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,209,102,0.28)' }}
    >
      <LinearGradient colors={today ? ['#8A1A36', '#4A1450', '#200A52'] : ['#5A1A48', '#2E1252', '#1B0A47']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <LightsString still={reduced} />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 16 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#FFD166', fontSize: 11, fontWeight: '800', letterSpacing: 1.1 }}>{dd.label.toUpperCase()}</Text>
          <Text maxFontSizeMultiplier={1.15} style={{ color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 3, lineHeight: 24 }} numberOfLines={2}>
            {today ? '¡Hoy tus pasos valen doble!' : `El ${Number(dd.day.slice(8, 10))}, tus pasos valen doble`}
          </Text>
          <Text maxFontSizeMultiplier={1.15} style={{ color: '#E6DBF7', fontSize: 12.5, lineHeight: 16, marginTop: 4 }} numberOfLines={2}>
            Para todos: 1 Punto cada {per} pasos
          </Text>
        </View>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <AnimatedGift size={64} still={reduced} />
          <View style={{ borderRadius: 999, paddingVertical: 4, paddingHorizontal: 11, backgroundColor: today ? '#FFD166' : 'rgba(255,255,255,0.12)' }}>
            {today ? <PulseX2 /> : <Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '800' }}>{faltan === 1 ? 'Mañana' : `En ${faltan} días`}</Text>}
          </View>
        </View>
      </View>
    </View>
  );
}
