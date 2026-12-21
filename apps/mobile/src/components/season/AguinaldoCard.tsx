import { useEffect } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient as SvgLinear, Path, Rect, Stop } from 'react-native-svg';
import { Text } from '@/components/ui/Text';
import { useSeason } from '@/hooks/useSeason';
import { useBoostPlaces } from '@/hooks/useBoosts';
import { boliviaDay } from '@/lib/bolivia';
import { localDay } from '@/lib/format';
import { DAILY_POINTS_CAP, POINTS_PER_STEP_UNIT } from '@/constants/business-rules';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fecha = (iso: string) => `${Number(iso.slice(8, 10))} de ${MESES[Number(iso.slice(5, 7)) - 1]}`;
const diasEntre = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
const hora = (iso: string) => {
  const d = new Date(iso);
  const h = (d.getUTCHours() + 20) % 24; // hora de Bolivia (UTC-4)
  const m = d.getUTCMinutes();
  return m ? `${h}:${String(m).padStart(2, '0')}` : `${h}:00`;
};
const conLa = (n: string) => (/^(plaza|plazuela)\b/i.test(n) ? `la ${n}` : /^(parque|mercado|paseo)\b/i.test(n) ? `el ${n}` : n);
const listaY = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);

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
// Antes del día avisa cuánto falta; el mismo día dice que hoy los pasos valen el doble. Después no se muestra.
// Si ese día hay Pasos dobles en plazas (boost_places), las nombra: ahí se suma todavía más.
export function AguinaldoCard() {
  const { data: season } = useSeason();
  const { data: places } = useBoostPlaces();
  const reduced = useReducedMotion();
  const dd = season?.double_day;
  if (!dd) return null;
  const hoy = localDay();
  const faltan = diasEntre(hoy, dd.day);
  if (faltan < 0) return null;
  const today = dd.today || faltan === 0;
  const per = (POINTS_PER_STEP_UNIT / 2).toLocaleString('es-BO');
  const plazas = (places ?? []).filter((p) => boliviaDay(new Date(p.starts_at)) === dd.day);
  // Si esos lugares también tienen Pasos dobles otros días seguidos (uno por día), se dice el rango: «Del 22 al 25».
  const names = new Set(plazas.map((p) => p.name));
  const dias = [...new Set((places ?? []).filter((p) => names.has(p.name)).map((p) => boliviaDay(new Date(p.starts_at))))].sort();
  const cuando = dias.length > 1 ? `Del ${Number(dias[0].slice(8, 10))} al ${fecha(dias[dias.length - 1])}, en` : 'En';
  const plazasTxt = plazas.length
    ? `${cuando} ${listaY(plazas.map((p) => conLa(p.name)))}, de ${hora(plazas[0].starts_at)} a ${hora(plazas[0].ends_at)}, cada ${plazas[0].steps_per_point.toLocaleString('es-BO')} pasos suman 1 Punto más.`
    : null;
  return (
    <View
      accessible
      accessibilityLabel={`${today ? `Hoy es el ${dd.label}: tus pasos valen el doble` : `${dd.label}: el ${fecha(dd.day)} tus pasos valen el doble`}. ${plazasTxt ?? ''}`}
      className="mx-5 mb-4 rounded-3xl overflow-hidden"
      style={{ borderWidth: 1, borderColor: 'rgba(255,209,102,0.28)' }}
    >
      <LinearGradient colors={today ? ['#8A1A36', '#4A1450', '#200A52'] : ['#5A1A48', '#2E1252', '#1B0A47']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      <LightsString still={reduced} />
      <View className="flex-row items-center" style={{ gap: 10, paddingHorizontal: 12, paddingTop: 24, paddingBottom: plazasTxt ? 10 : 16 }}>
        <AnimatedGift size={50} still={reduced} />
        <View className="flex-1">
          <Text style={{ color: '#FFD166', fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2 }}>{dd.label.toUpperCase()}</Text>
          <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800', marginTop: 2, lineHeight: 21 }}>
            {today ? '¡Hoy tus pasos valen el doble!' : `El ${fecha(dd.day)} tus pasos valen el doble`}
          </Text>
          <Text style={{ color: '#E6DBF7', fontSize: 12.5, lineHeight: 17, marginTop: 3 }}>
            Cada {per} pasos, 1 Punto, hasta {DAILY_POINTS_CAP * 2} Puntos {today ? 'hasta medianoche' : 'ese día'}. Es para todos: sal a caminar en familia.
          </Text>
        </View>
        <View className="items-center justify-center rounded-2xl" style={{ minWidth: 54, paddingVertical: 8, paddingHorizontal: 8, backgroundColor: today ? '#FFD166' : 'rgba(255,255,255,0.1)' }}>
          {today ? (
            <PulseX2 />
          ) : (
            <>
              <Text style={{ color: '#fff', fontSize: 21, fontWeight: '900', lineHeight: 23 }}>{faltan}</Text>
              <Text style={{ color: '#E6DBF7', fontSize: 10.5, fontWeight: '700' }}>{faltan === 1 ? 'día' : 'días'}</Text>
            </>
          )}
        </View>
      </View>
      {plazasTxt ? (
        <View className="flex-row items-center" style={{ gap: 8, marginHorizontal: 12, marginBottom: 12, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 14, backgroundColor: 'rgba(98,240,182,0.12)', borderWidth: 1, borderColor: 'rgba(98,240,182,0.28)' }}>
          <View style={{ paddingHorizontal: 6, paddingVertical: 1, borderRadius: 999, backgroundColor: '#62F0B6' }}>
            <Text style={{ color: '#12382A', fontSize: 10.5, fontWeight: '900' }}>+x2</Text>
          </View>
          <Text style={{ flex: 1, color: '#CFF5E4', fontSize: 12, lineHeight: 16, fontWeight: '600' }}>{plazasTxt}</Text>
        </View>
      ) : null}
    </View>
  );
}
