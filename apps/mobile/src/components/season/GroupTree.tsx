import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useQueryClient } from '@tanstack/react-query';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient as SvgLinear, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { AvatarImage } from '@/components/ui/AvatarImage';
import { letItSnow } from '@/components/season/Snowfall';
import { celebrate } from '@/store/useCelebrationStore';
import { useAuthStore } from '@/store/useAuthStore';
import { usePostGroupNote } from '@/hooks/useGroupDetail';
import { claimTreeBadge, useGroupTree, type GroupTree } from '@/hooks/useSeason';
import { buzz } from '@/lib/haptics';
import { colors } from '@/theme/tokens';

// Árbol de Navidad del grupo (migración 0172): una luz por día. Se enciende si al menos la mitad del grupo cumplió su
// meta ese día. Las luces van colgadas de guirnaldas, de abajo hacia arriba, hacia la estrella.
// Las luces encendidas titilan; la de hoy late mientras falta gente; al encenderse hace un «pop». Tocar una luz muestra ese día.
const VB = { w: 160, h: 200 };
export const BULB_COLORS = ['#FF5D6A', '#FFD166', '#62F0B6', '#8FB8FF', '#FF9AD1'];
// Pisos del árbol (de abajo hacia arriba): dónde cuelga la guirnalda y cuánto mide de ancho.
const ROWS = [
  { y: 146, half: 56, n: 7 },
  { y: 121, half: 45, n: 5 },
  { y: 97, half: 35, n: 5 },
  { y: 74, half: 24, n: 4 },
  { y: 52, half: 13, n: 3 },
];

// Con menos de 24 luces se reparten en todos los pisos (más abajo, más luces), así el árbol se ve lleno.
function rowCounts(count: number) {
  const full = ROWS.reduce((a, r) => a + r.n, 0);
  const out = ROWS.map((r) => Math.max(1, Math.round((r.n * count) / full)));
  let diff = count - out.reduce((a, b) => a + b, 0);
  for (let i = 0; diff !== 0 && i < 50; i++) {
    const k = i % out.length;
    if (diff > 0 && out[k] < ROWS[k].n) { out[k]++; diff--; }
    else if (diff < 0 && out[out.length - 1 - k] > 1) { out[out.length - 1 - k]--; diff++; }
  }
  return out;
}

// Punto de una curva cuadrática (la guirnalda cuelga un poco en el medio).
function quad(t: number, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number) {
  const u = 1 - t;
  return { x: u * u * x0 + 2 * u * t * cx + t * t * x1, y: u * u * y0 + 2 * u * t * cy + t * t * y1 };
}

function layout(count: number) {
  const pts: { x: number; y: number }[] = [];
  const swags: string[] = [];
  rowCounts(count).forEach((n, ri) => {
    const r = ROWS[ri];
    const x0 = 80 - r.half, x1 = 80 + r.half, y0 = r.y - 5, y1 = r.y - 5 + (ri % 2 ? -2 : 2), cx = 80, cy = r.y + 9;
    swags.push(`M${x0} ${y0} Q ${cx} ${cy} ${x1} ${y1}`);
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : 0.12 + (0.76 * i) / (n - 1);
      pts.push(quad(t, x0, y0, cx, cy, x1, y1));
    }
  });
  return { pts: pts.slice(0, count), swags };
}

const STAR = 'M80 4 L85 15.2 L97 16.3 L88 24.4 L90.8 36.2 L80 30 L69.2 36.2 L72 24.4 L63 16.3 L75 15.2 Z';

export function TreeArt({ tree, size = 150, todayIndex, popIndex, selected, onPressLight }: {
  tree: Pick<GroupTree, 'days' | 'complete'>;
  size?: number;
  todayIndex?: number;
  popIndex?: number;
  selected?: number | null;
  onPressLight?: (i: number) => void;
}) {
  const n = Math.min(tree.days.length, 24);
  const { pts, swags } = useMemo(() => layout(n), [n]);
  const k = size / VB.w;
  const h = VB.h * k;
  return (
    <View style={{ width: size, height: h }}>
      {/* Resplandor de la estrella cuando el árbol está completo. */}
      {tree.complete ? <StarGlow x={80 * k} y={22 * k} r={34 * k} /> : null}
      <Svg width={size} height={h} viewBox={`0 0 ${VB.w} ${VB.h}`}>
        <Defs>
          <SvgLinear id="tr-top" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#3FCB8C" />
            <Stop offset="1" stopColor="#127550" />
          </SvgLinear>
          <SvgLinear id="tr-mid" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#34B87E" />
            <Stop offset="1" stopColor="#0F6545" />
          </SvgLinear>
          <SvgLinear id="tr-low" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#2CA872" />
            <Stop offset="1" stopColor="#0B583B" />
          </SvgLinear>
          <SvgLinear id="tr-trunk" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#A0703F" />
            <Stop offset="1" stopColor="#6B4527" />
          </SvgLinear>
          <SvgLinear id="tr-star" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFF1B8" />
            <Stop offset="1" stopColor="#FFB23E" />
          </SvgLinear>
          <RadialGradient id="tr-ground" cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor="#000" stopOpacity="0.35" />
            <Stop offset="1" stopColor="#000" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        {/* Sombra en el piso y tronco. */}
        <Ellipse cx={80} cy={186} rx={62} ry={9} fill="url(#tr-ground)" />
        <Rect x={72} y={160} width={16} height={24} rx={3} fill="url(#tr-trunk)" />
        {/* Copa en tres pisos con el borde de abajo en ondas, y un brillo del lado izquierdo. */}
        <Path d="M80 92 L150 160 Q 140 166 128 162 Q 116 168 104 163 Q 92 169 80 164 Q 68 169 56 163 Q 44 168 32 162 Q 20 166 10 160 Z" fill="url(#tr-low)" />
        <Path d="M80 92 L28 151 Q 20 158 10 160 Z" fill="#FFFFFF" opacity={0.07} />
        <Path d="M80 58 L134 122 Q 124 128 113 124 Q 102 130 91 125 Q 80 131 69 125 Q 58 130 47 124 Q 36 128 26 122 Z" fill="url(#tr-mid)" />
        <Path d="M80 58 L38 113 Q 32 119 26 122 Z" fill="#FFFFFF" opacity={0.08} />
        <Path d="M80 24 L116 82 Q 107 88 98 84 Q 89 90 80 85 Q 71 90 62 84 Q 53 88 44 82 Z" fill="url(#tr-top)" />
        <Path d="M80 24 L54 72 Q 49 79 44 82 Z" fill="#FFFFFF" opacity={0.1} />
        {/* Guirnaldas doradas. */}
        {swags.map((d, i) => (
          <G key={i}>
            <Path d={d} stroke="#F4D58D" strokeOpacity={0.75} strokeWidth={1.3} fill="none" />
            <Path d={d} stroke="#FFF3C9" strokeOpacity={0.6} strokeWidth={0.6} strokeDasharray="1 3" fill="none" />
          </G>
        ))}
        {/* Luces: casquillo + foco. Apagadas, verde oscuro con borde. */}
        {pts.map((p, i) => {
          const lit = !!tree.days[i]?.lit;
          const c = BULB_COLORS[i % BULB_COLORS.length];
          return (
            <G key={i}>
              <Rect x={p.x - 1.6} y={p.y - 1.2} width={3.2} height={2.6} rx={0.8} fill={lit ? '#E6C36A' : '#3F5A4C'} />
              <Ellipse cx={p.x} cy={p.y + 4} rx={lit ? 3.9 : 3.2} ry={lit ? 4.8 : 4} fill={lit ? c : '#0C3A2A'} stroke={lit ? '#FFFFFF' : '#2C6B54'} strokeOpacity={lit ? 0.55 : 1} strokeWidth={lit ? 0.7 : 1} />
              {lit ? <Ellipse cx={p.x - 1.2} cy={p.y + 2.6} rx={1.1} ry={1.5} fill="#FFFFFF" opacity={0.85} /> : null}
              {selected === i ? <Circle cx={p.x} cy={p.y + 4} r={8.5} fill="none" stroke="#FFFFFF" strokeWidth={1.4} /> : null}
            </G>
          );
        })}
        {/* Estrella: dorada con el árbol completo; si no, apagada. */}
        <Path d={STAR} fill={tree.complete ? 'url(#tr-star)' : '#27203F'} stroke={tree.complete ? '#FFF6D6' : '#7B6AA8'} strokeWidth={1.4} strokeLinejoin="round" />
      </Svg>
      {/* Brillos animados encima de cada luz encendida (titilan, cada una a su ritmo). */}
      {pts.map((p, i) => (tree.days[i]?.lit ? <Twinkle key={i} x={p.x * k} y={(p.y + 4) * k} r={9 * k} color={BULB_COLORS[i % BULB_COLORS.length]} delay={(i * 370) % 1900} pop={i === popIndex} /> : null))}
      {todayIndex != null && todayIndex >= 0 && todayIndex < pts.length && !tree.days[todayIndex]?.lit ? (
        <TodayPulse x={pts[todayIndex].x * k} y={(pts[todayIndex].y + 4) * k} />
      ) : null}
      {/* Zonas para tocar cada luz. */}
      {onPressLight
        ? pts.map((p, i) => (
            <Press
              key={i}
              accessibilityRole="button"
              accessibilityLabel={`Luz del ${diaLargo(tree.days[i]?.day)}${tree.days[i]?.lit ? ', encendida' : ''}`}
              onPress={() => onPressLight(i)}
              haptic="selection"
              style={{ position: 'absolute', left: p.x * k - 12, top: (p.y + 4) * k - 12, width: 24, height: 24, borderRadius: 12 }}
            />
          ))
        : null}
    </View>
  );
}

// Brillo de una luz: un halo de su color que sube y baja. Si `pop`, primero hace un estallido (la luz se acaba de encender).
function Twinkle({ x, y, r, color, delay, pop }: { x: number; y: number; r: number; color: string; delay: number; pop?: boolean }) {
  const reduced = useReducedMotion();
  const t = useSharedValue(0.55);
  const burst = useSharedValue(pop ? 0 : 1);
  useEffect(() => {
    if (reduced) return;
    t.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), withTiming(0.35, { duration: 1100, easing: Easing.inOut(Easing.sin) })), -1));
  }, [reduced, t, delay]);
  useEffect(() => {
    if (!pop) return;
    burst.value = 0;
    burst.value = withDelay(350, withSpring(1, { damping: 7, stiffness: 140 }));
  }, [pop, burst]);
  const halo = useAnimatedStyle(() => ({ opacity: t.value * 0.55 * burst.value, transform: [{ scale: 0.7 + t.value * 0.45 + (1 - burst.value) * 1.4 }] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: color, shadowColor: color, shadowOpacity: 0.9, shadowRadius: r, shadowOffset: { width: 0, height: 0 } }, halo]}
    />
  );
}

// Resplandor de la estrella con el árbol completo: late suave.
function StarGlow({ x, y, r }: { x: number; y: number; r: number }) {
  const reduced = useReducedMotion();
  const t = useSharedValue(0.6);
  useEffect(() => {
    if (reduced) return;
    t.value = withRepeat(withSequence(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.sin) }), withTiming(0.55, { duration: 1300, easing: Easing.inOut(Easing.sin) })), -1);
  }, [reduced, t]);
  const style = useAnimatedStyle(() => ({ opacity: t.value, transform: [{ scale: 0.85 + t.value * 0.3 }] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: 'rgba(255,209,102,0.28)', shadowColor: '#FFD166', shadowOpacity: 1, shadowRadius: r * 0.8, shadowOffset: { width: 0, height: 0 } }, style]}
    />
  );
}

// La luz de hoy late mientras falta gente: «acá va la de hoy».
function TodayPulse({ x, y }: { x: number; y: number }) {
  const reduced = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    t.value = withRepeat(withSequence(withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 900, easing: Easing.in(Easing.quad) })), -1);
  }, [reduced, t]);
  const style = useAnimatedStyle(() => ({ opacity: 0.35 + t.value * 0.65, transform: [{ scale: 0.8 + t.value * 0.5 }] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: x - 9, top: y - 9, width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#FFD166' }, style]}
    />
  );
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
function diaLargo(iso?: string) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const f = new Date(y, m - 1, d);
  return `${DIAS[f.getDay()]} ${d} ${MESES[m - 1]}`;
}

type Member = { id: string; name: string; photoUrl: string | null };

function Faces({ people, ring }: { people: Member[]; ring: string }) {
  return (
    <View className="flex-row">
      {people.slice(0, 6).map((m, i) => (
        <View key={m.id} style={{ width: 24, height: 24, borderRadius: 12, overflow: 'hidden', marginLeft: i ? -7 : 0, borderWidth: 1.5, borderColor: ring, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' }}>
          <AvatarImage uri={m.photoUrl} style={{ width: '100%', height: '100%' }} fallback={<Text style={{ fontSize: 10.5, fontWeight: '800', color: colors.mintDark }}>{(m.name || 'C')[0]?.toUpperCase()}</Text>} />
        </View>
      ))}
    </View>
  );
}

// Tarjeta del árbol en el detalle del grupo.
export function GroupTreeCard({ groupId, members }: { groupId: string; members: Member[] }) {
  const { data: tree } = useGroupTree(groupId);
  const userId = useAuthStore((s) => s.session?.user.id);
  const queryClient = useQueryClient();
  const postNote = usePostGroupNote(groupId);
  const [selected, setSelected] = useState<number | null>(null);
  const [popToday, setPopToday] = useState(false);
  const [nudged, setNudged] = useState(false);
  const todayIndex = tree?.today ? tree.days.findIndex((d) => d.day === tree.today!.day) : -1;
  const todayLit = !!tree?.today?.lit;
  const nudgeKey = tree?.today ? `camina_tree_nudge_${groupId}_${tree.today.day}` : null;

  // Cuando se ve por primera vez la luz de hoy encendida: la luz hace «pop», cae nieve y sale un aviso. Una vez por grupo y por día.
  useEffect(() => {
    if (!tree?.today || !todayLit) return;
    const key = `camina_tree_${groupId}_${tree.today.day}`;
    AsyncStorage.getItem(key)
      .then((v) => {
        if (v) return;
        AsyncStorage.setItem(key, '1').catch(() => {});
        setPopToday(true);
        buzz.success();
        letItSnow(5000);
        celebrate({ kind: 'toast', icon: 'gift', title: tree.complete ? '¡El árbol del grupo está encendido!' : '¡Encendieron la luz de hoy!' });
      })
      .catch(() => {});
  }, [groupId, tree?.today, tree?.complete, todayLit]);

  // Estrella encendida: pedir la insignia «Árbol encendido» para todo el grupo (si ya la tienen, no pasa nada).
  useEffect(() => {
    if (!tree?.complete) return;
    claimTreeBadge(groupId).then((n) => { if (n > 0) queryClient.invalidateQueries({ queryKey: ['badges'] }); }).catch(() => {});
  }, [groupId, tree?.complete, queryClient]);

  useEffect(() => {
    if (!nudgeKey) return;
    AsyncStorage.getItem(nudgeKey).then((v) => setNudged(!!v)).catch(() => {});
  }, [nudgeKey]);

  if (!tree) return null;
  const today = tree.today;
  const byId = new Map(members.map((m) => [m.id, m]));
  const metToday = (today?.met_ids ?? []).map((id) => byId.get(id)).filter((m): m is Member => !!m);
  const missing = today ? Math.max(0, today.need - today.met) : 0;
  const toStar = Math.max(0, tree.goal - tree.lit);
  const sel = selected != null ? tree.days[selected] : null;
  const selPeople = (sel?.ids ?? []).map((id) => byId.get(id)).filter((m): m is Member => !!m);
  const selFuture = !!sel && !!today && sel.day > today.day;

  const nudge = () => {
    if (!userId || !nudgeKey || nudged) return;
    const text = missing === 1
      ? '🎄 ¡Falta 1 persona para encender la luz de hoy en nuestro árbol! ¿Quién sale a caminar?'
      : `🎄 ¡Faltan ${missing} personas para encender la luz de hoy en nuestro árbol! ¿Quién sale a caminar?`;
    postNote.mutate({ userId, text }, {
      onSuccess: () => {
        setNudged(true);
        AsyncStorage.setItem(nudgeKey, '1').catch(() => {});
        buzz.success();
        celebrate({ kind: 'toast', icon: 'users', title: 'Avisaste al grupo en el chat' });
      },
    });
  };

  return (
    <View className="mx-5 mb-3 rounded-3xl overflow-hidden" style={{ borderWidth: 1, borderColor: tree.complete ? 'rgba(255,209,102,0.45)' : 'rgba(98,240,182,0.22)' }}>
      <LinearGradient colors={tree.complete ? ['#1B3A2A', '#0E2E26', '#1A1238'] : ['#123A2E', '#0D2A23', '#14122E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      <View className="flex-row items-center" style={{ paddingLeft: 8, paddingRight: 16, paddingTop: 12 }}>
        <TreeArt tree={tree} size={136} todayIndex={todayIndex} popIndex={popToday ? todayIndex : undefined} selected={selected} onPressLight={(i) => setSelected((s) => (s === i ? null : i))} />
        <View className="flex-1" style={{ marginLeft: 8 }}>
          <Text style={{ color: tree.complete ? '#FFD166' : colors.mint, fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2 }}>ÁRBOL DEL GRUPO</Text>
          <Text style={{ color: '#fff', fontSize: 28, fontWeight: '900', marginTop: 2, fontVariant: ['tabular-nums'] }}>
            {tree.lit}
            <Text style={{ color: '#BFE9D6', fontSize: 14, fontWeight: '700' }}> de {tree.lights} luces</Text>
          </Text>
          {/* Una barrita por día: encendidas en color, hoy con borde, las que faltan apagadas. */}
          <View className="flex-row" style={{ gap: 3, marginTop: 6 }}>
            {tree.days.map((d, i) => (
              <View key={d.day} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: d.lit ? BULB_COLORS[i % BULB_COLORS.length] : 'rgba(255,255,255,0.12)', borderWidth: i === todayIndex && !d.lit ? 1 : 0, borderColor: '#FFD166' }} />
            ))}
          </View>
          <Text style={{ color: '#BFE9D6', fontSize: 12.5, lineHeight: 17, marginTop: 7 }}>
            {tree.complete ? '¡Árbol encendido! Ganaron la insignia «Árbol encendido».' : `Con ${tree.goal} se enciende la estrella y ganan una insignia. ${toStar === 1 ? 'Falta 1' : `Faltan ${toStar}`}.`}
          </Text>
        </View>
      </View>

      {sel ? (
        // La luz que tocaste: qué día es y quién cumplió.
        <View className="mx-3 mt-2 rounded-2xl" style={{ paddingHorizontal: 12, paddingVertical: 10, backgroundColor: 'rgba(255,255,255,0.08)' }}>
          <Text style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>
            {diaLargo(sel.day).replace(/^./, (c) => c.toUpperCase())} · {selFuture ? 'todavía no llega' : sel.lit ? 'luz encendida' : today && sel.day === today.day ? 'luz de hoy' : 'quedó apagada'}
          </Text>
          {!selFuture ? (
            <View className="flex-row items-center mt-1.5" style={{ gap: 8 }}>
              {selPeople.length ? <Faces people={selPeople} ring="#1A3A30" /> : null}
              <Text style={{ color: '#BFE9D6', fontSize: 12, flex: 1 }} numberOfLines={2}>
                {selPeople.length ? `${selPeople.map((m) => (m.id === userId ? 'Tú' : m.name.split(' ')[0])).join(', ')} ${selPeople.length === 1 ? 'cumplió' : 'cumplieron'} su meta` : 'Nadie cumplió su meta ese día'}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {today ? (
        <View className="mx-3 mt-2 rounded-2xl flex-row items-center" style={{ gap: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: todayLit ? 'rgba(255,209,102,0.16)' : 'rgba(255,255,255,0.07)' }}>
          <View className="flex-1">
            <Text style={{ color: todayLit ? '#FFE3A0' : '#fff', fontSize: 13, fontWeight: '800' }}>
              {todayLit ? '¡Encendieron la luz de hoy!' : missing === 1 ? 'Hoy falta 1 persona para la luz' : `Hoy faltan ${missing} personas para la luz`}
            </Text>
            <View className="flex-row items-center mt-1.5" style={{ gap: 6 }}>
              {metToday.length ? <Faces people={metToday} ring="#163229" /> : null}
              <Text style={{ color: '#BFE9D6', fontSize: 11.5 }}>{today.met >= today.need ? `${today.met} cumplieron su meta` : `${today.met} de ${today.need} cumplieron su meta`}</Text>
            </View>
          </View>
          {!todayLit ? (
            <Press
              accessibilityRole="button"
              accessibilityLabel={nudged ? 'Ya avisaste al grupo hoy' : 'Avisar al grupo en el chat'}
              disabled={nudged || postNote.isPending}
              onPress={nudge}
              style={{ paddingHorizontal: 12, paddingVertical: 9, borderRadius: 999, backgroundColor: nudged ? 'rgba(255,255,255,0.1)' : colors.mint }}
            >
              <Text style={{ color: nudged ? '#BFE9D6' : colors.mintDark, fontSize: 12.5, fontWeight: '800' }}>{nudged ? 'Avisado ✓' : 'Avisar al grupo'}</Text>
            </Press>
          ) : null}
        </View>
      ) : null}

      <Text style={{ color: '#8FC4AE', fontSize: 11.5, lineHeight: 16, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 }}>
        Cada día, si al menos la mitad del grupo cumple su meta, se enciende una luz. Toca una luz para ver ese día. Va hasta el {Number(tree.to.slice(8, 10))} de diciembre.
      </Text>
    </View>
  );
}

// Chip chiquito para la lista de Grupos.
export function TreeChip({ tree }: { tree: GroupTree }) {
  return (
    <View className="flex-row items-center rounded-full" style={{ gap: 4, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: 'rgba(14,46,38,0.75)', borderWidth: 1, borderColor: tree.complete ? 'rgba(255,209,102,0.6)' : 'rgba(98,240,182,0.3)' }}>
      <Svg width={12} height={14} viewBox="0 0 12 14">
        <Path d="M6 0.5 L11.5 10 L0.5 10 Z" fill="#2FB57A" />
        <Rect x={5} y={10} width={2} height={3} fill="#8A5A3A" />
        <Circle cx={6} cy={1.2} r={1.4} fill={tree.complete ? '#FFD166' : '#7B6AA8'} />
        <Circle cx={4.2} cy={6.5} r={0.9} fill="#FF5D6A" />
        <Circle cx={7.6} cy={8} r={0.9} fill="#FFD166" />
      </Svg>
      <Text style={{ color: '#CFF5E4', fontSize: 11, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{tree.lit}/{tree.lights}</Text>
      {tree.today?.lit ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFD166' }} /> : null}
    </View>
  );
}
