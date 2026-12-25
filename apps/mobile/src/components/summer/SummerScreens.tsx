// Página de Summer adentro de Camina: inicio (compra por WhatsApp, redes, mapa y las 6 fiestas), mapa completo y ficha de cada fiesta.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { Spinner } from '@/components/ui/Spinner';
import { LocalImage } from '@/components/ui/LocalImage';
import { heavy } from '@/components/ruta/heavy';
import { ChevronLeft, Clock, Footprints, Instagram, Locate, MapIcon, MapPin, ShoppingBag, TShirt, TiktokIcon, WhatsApp, X } from '@/components/icons';
import { colors } from '@/theme/tokens';
import { isBoostLive, type BoostPlace } from '@/hooks/useBoosts';
import { buzz } from '@/lib/haptics';
import { openLink, openWhatsapp } from '@/lib/open-link';
import { boliviaTime } from '@/lib/promo';
import { SALE_POINT, SUMMER_LINKS, buyUrl, directionsUrl, isPartyOver, spotsOf, type LiveParty } from '@/lib/summer';
import { routeTo, type RouteError, type SummerRoute } from '@/lib/summer-route';
import type { Goer, SummerNight } from '@/hooks/useSummer';
import { Faces, GoingRow } from './SummerGoing';
import { SummerMap } from './SummerMap';
import { NightBanner } from './SummerNight';
import { BG, INK, MINT, MUTED, PINK } from './colors';

const LOGO = require('@/../assets/summer/logo.webp');
const MM = require('@/../assets/summer/mm.webp');
const REEK = require('@/../assets/summer/reek.webp');

type P = LiveParty<BoostPlace>;
const NO_VENUE = 'Lugar por anunciar';
const pill = { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 16, paddingVertical: 14 } as const;
const buy = (p?: P | null) => { void openWhatsapp(buyUrl(p), SUMMER_LINKS.telefono); };
const NETS = [
  { name: 'Instagram', Icon: Instagram, open: () => { void openLink(SUMMER_LINKS.instagram); } },
  { name: 'TikTok', Icon: TiktokIcon, open: () => { void openLink(SUMMER_LINKS.tiktok); } },
];
// Sin lugar confirmado no hay zona donde sumar: esa fiesta no promete pasos dobles.
const hasDouble = (p: P) => p.venue != null;
const isLive = (p: P, now: number) => p.boosts.some((b) => isBoostLive(b, now));

function X2() {
  return (
    <View style={{ backgroundColor: MINT, borderRadius: 9, paddingHorizontal: 7, paddingVertical: 3 }}>
      <Text allowFontScaling={false} style={{ ...heavy(), color: INK, fontSize: 12, lineHeight: 16 }}>x2</Text>
    </View>
  );
}

function Round({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <Press accessibilityRole="button" accessibilityLabel={label} hitSlop={8} onPress={onPress}
      style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(22,16,31,0.78)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}>
      {children}
    </Press>
  );
}

function DayBox({ p, size }: { p: P; size: 'list' | 'sheet' }) {
  const big = size === 'sheet';
  return (
    <View style={{ width: big ? 78 : 52, height: big ? 78 : 52, borderRadius: big ? 22 : 15, backgroundColor: 'rgba(240,20,140,0.16)', alignItems: 'center', justifyContent: 'center' }}>
      <Text allowFontScaling={false} style={{ color: '#FF7CC0', fontSize: big ? 18 : 12, lineHeight: big ? 22 : 15, fontWeight: '700' }}>{p.wd}</Text>
      <Text allowFontScaling={false} style={{ ...heavy(), color: '#fff', fontSize: big ? 30 : 20, lineHeight: big ? 35 : 23 }}>{p.day}</Text>
    </View>
  );
}

function BuyButton({ p }: { p: P | null }) {
  return (
    <Press accessibilityRole="link" accessibilityLabel={p ? `Comprar entrada para ${p.name} por WhatsApp` : 'Comprar entradas por WhatsApp'} onPress={() => buy(p)} haptic="light" feedback="scale" style={{ ...pill, flex: 1, backgroundColor: MINT }}>
      <WhatsApp size={18} color={INK} />
      <Text maxFontSizeMultiplier={1.15} style={{ color: INK, fontWeight: '800', fontSize: 15 }}>Comprar</Text>
    </Press>
  );
}

function DoubleButton({ onPress }: { onPress: () => void }) {
  return (
    <Press accessibilityRole="button" onPress={onPress} haptic="light" feedback="scale" style={{ ...pill, flex: 1, backgroundColor: MINT }}>
      <Footprints size={18} color={INK} />
      <Text maxFontSizeMultiplier={1.15} style={{ color: INK, fontWeight: '800', fontSize: 15 }}>Sumar doble</Text>
    </Press>
  );
}

// Vista quieta del mapa con su botón: en la página van las 6 fiestas y en cada fiesta su lugar.
function MapCard({ parties, width, height, sel, zones, onOpen }: { parties: P[]; width: number; height: number; sel: number | null; zones?: BoostPlace[]; onOpen: (day?: number) => void }) {
  return (
    <View style={{ borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }}>
      <SummerMap parties={parties} width={width} height={height} sel={sel} zones={zones} onSel={(d) => onOpen(d || undefined)} />
      <Press accessibilityRole="button" onPress={() => onOpen()} style={{ position: 'absolute', left: 12, bottom: 12, flexDirection: 'row', gap: 6, alignItems: 'center', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: 'rgba(22,16,31,0.88)', borderWidth: 1, borderColor: 'rgba(98,240,182,0.5)' }}>
        <MapIcon size={15} color={MINT} />
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>Abrir mapa</Text>
      </Press>
    </View>
  );
}

export function SummerHub({ parties, now, goers, counts, night, onBack, onMap, onSale, onParty }: { parties: P[]; now: number; goers: Goer[] | null; counts: Record<string, number>; night: SummerNight | null; onBack: () => void; onMap: (day?: number) => void; onSale: () => void; onParty: (day: number) => void }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const hero = 245 + insets.top;
  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <View style={{ height: hero, overflow: 'hidden', backgroundColor: '#2B1168' }}>
          <View style={{ position: 'absolute', left: width / 2 - 175, top: insets.top - 67, width: 350, height: 350, borderRadius: 175, backgroundColor: '#4A22A6' }} />
          <LinearGradient colors={['rgba(22,16,31,0)', 'rgba(22,16,31,0)', BG]} locations={[0, 0.72, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          <LocalImage source={LOGO} accessible accessibilityLabel="Summer 26/27, del 26 al 31 de diciembre" contentFit="contain" style={{ position: 'absolute', top: insets.top + 37, left: (width - 290) / 2, width: 290, height: 141 }} />
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: -30 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <LocalImage source={MM} style={{ width: 56, height: 56, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' }} />
            <View style={{ flex: 1 }}>
              <Text accessibilityRole="header" style={{ ...heavy(), color: '#fff', fontSize: 22, lineHeight: 27 }}>Summer Tarija</Text>
              <Text style={{ color: MUTED, fontSize: 13.5 }}>6 fiestas · 26 al 31 de diciembre</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
            <Press accessibilityRole="link" onPress={() => buy()} haptic="light" feedback="scale" style={{ ...pill, flex: 1, backgroundColor: MINT }}>
              <WhatsApp size={18} color={INK} />
              <Text maxFontSizeMultiplier={1.15} style={{ color: INK, fontWeight: '800', fontSize: 15 }}>Comprar por WhatsApp</Text>
            </Press>
            {NETS.map(({ name, Icon, open }) => (
              <Press key={name} accessibilityRole="link" accessibilityLabel={`${name} de Summer`} onPress={open} style={{ width: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#2E2247' }}>
                <Icon size={21} color="#fff" />
              </Press>
            ))}
          </View>
          {night ? <View style={{ marginTop: 14 }}><NightBanner night={night} inset={0} /></View> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, borderRadius: 20, padding: 14, backgroundColor: '#1C3A34', borderWidth: 1, borderColor: 'rgba(98,240,182,0.35)' }}>
            <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: MINT, alignItems: 'center', justifyContent: 'center' }}>
              <Text allowFontScaling={false} style={{ ...heavy(), color: INK, fontSize: 17 }}>x2</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>Bailar también suma</Text>
              <Text style={{ color: '#BFE9D9', fontSize: 13, lineHeight: 18 }}>En cada fiesta tus pasos valen doble. Lleva tu celular contigo.</Text>
            </View>
          </View>
          <Press accessibilityRole="button" accessibilityLabel={`Punto de venta: ${SALE_POINT.address}. Cómo llegar`} onPress={onSale}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, borderRadius: 20, padding: 14, backgroundColor: '#221933', borderWidth: 1, borderColor: '#3A2C52' }}>
            <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(240,20,140,0.2)', alignItems: 'center', justifyContent: 'center' }}><ShoppingBag size={20} color="#FF7CC0" /></View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>Punto de venta</Text>
              <Text style={{ color: '#B9AED9', fontSize: 12.5, lineHeight: 17 }}>{SALE_POINT.address}{'\n'}{SALE_POINT.hours}</Text>
            </View>
            <Text style={{ color: MINT, fontSize: 13, fontWeight: '800' }}>Cómo llegar</Text>
          </Press>
          <Text accessibilityRole="header" style={{ color: '#F0EBFA', fontSize: 19, fontWeight: '700', marginTop: 20, marginBottom: 10 }}>Dónde son</Text>
          <MapCard parties={parties} width={width - 42} height={300} sel={null} onOpen={onMap} />
          <Text accessibilityRole="header" style={{ color: '#F0EBFA', fontSize: 19, fontWeight: '700', marginTop: 22, marginBottom: 10 }}>Las 6 fiestas</Text>
          <View style={{ gap: 10 }}>
            {parties.map((p) => {
              const over = isPartyOver(p, now);
              const here = (goers ?? []).filter((g) => g.day === p.date);
              const friends = here.filter((g) => !g.is_me);
              const going = !over && here.length > friends.length;
              return (
                <Press key={p.day} accessibilityRole="button" accessibilityLabel={`${p.name}, ${p.weekday} ${p.day}, ${over ? 'ya pasó' : p.venue ?? NO_VENUE}`} onPress={() => onParty(p.day)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, padding: 10, opacity: over ? 0.5 : 1, backgroundColor: '#221933', borderWidth: 1, borderColor: isLive(p, now) ? MINT : '#3A2C52' }}>
                  <DayBox p={p} size="list" />
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ color: '#fff', fontSize: 15.5, fontWeight: '800' }}>{p.name}</Text>
                    <Text numberOfLines={1} style={{ color: '#B9AED9', fontSize: 12.5 }}>{over ? 'Ya pasó' : p.venue ?? NO_VENUE}</Text>
                    {going || (!over && friends.length) ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5 }}>
                        <Faces people={friends} size={22} />
                        <Text numberOfLines={1} style={{ color: MINT, fontSize: 12, fontWeight: '800', flexShrink: 1 }}>{[going ? 'Vas' : '', friends.length ? `${friends.length} ${friends.length === 1 ? 'amigo' : 'amigos'}` : ''].filter(Boolean).join(' con ')}{!going ? (friends.length === 1 ? ' va' : ' van') : ''}</Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    {hasDouble(p) ? <X2 /> : null}
                    {!over && counts[p.date] ? <Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '800' }}>{counts[p.date].toLocaleString('es-BO')} van</Text> : null}
                  </View>
                </Press>
              );
            })}
          </View>
        </View>
      </ScrollView>
      <View style={{ position: 'absolute', left: 16, top: insets.top + 6 }}>
        <Round label="Volver" onPress={onBack}><ChevronLeft size={20} color="#fff" /></Round>
      </View>
    </View>
  );
}

function SheetLine({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 }}>
      {icon}
      <Text numberOfLines={1} style={{ color: MUTED, fontSize: 13, flexShrink: 1 }}>{text}</Text>
    </View>
  );
}

const SALE = 0; // «día» del punto de venta en el mapa
type Way = { sel: number; status: 'loading' } | { sel: number; status: 'ok'; route: SummerRoute } | { sel: number; status: RouteError };

// Mapa completo: tocar una fiesta (o su día) acerca el mapa a ese lugar, y «Cómo llegar» dibuja el camino ahí mismo.
export function SummerMapScreen({ parties, now, sel, zoomed, wantsWay, onSel, onBack, onParty, onDouble }: { parties: P[]; now: number; sel: number; zoomed: boolean; wantsWay: boolean; onSel: (day: number) => void; onBack: () => void; onParty: (day: number) => void; onDouble: (b: BoostPlace[]) => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [near, setNear] = useState(zoomed || wantsWay);
  const [fly, setFly] = useState(0);
  const [wayState, setWay] = useState<Way | null>(null);
  const sale = sel === SALE;
  const p = parties.find((x) => x.day === sel) ?? parties[0];
  const way = wayState?.sel === sel ? wayState : null;
  const route = way?.status === 'ok' ? way.route : null;
  const spots = sale ? [{ name: 'Punto de venta', lat: SALE_POINT.lat, lng: SALE_POINT.lng }] : spotsOf(p);
  const spotsKey = spots.map((s) => `${s.lat},${s.lng}`).join('|');

  const pick = (day: number) => { setNear(true); setWay(null); setFly((n) => n + 1); onSel(day); };
  const showWay = useCallback(async () => {
    if (!spots.length) return;
    setNear(true);
    setWay({ sel, status: 'loading' });
    const r = await routeTo(spots);
    // Si mientras tanto eligió otro lugar, este camino ya no va.
    setWay((cur) => (cur?.sel !== sel ? cur : typeof r === 'string' ? { sel, status: r } : { sel, status: 'ok', route: r }));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `spots` se arma en cada dibujo; alcanza con sus números
  }, [sel, spotsKey]);
  // Viene de «Cómo llegar» en la ficha: el camino se busca solo, una vez.
  const asked = useRef(false);
  useEffect(() => {
    if (!wantsWay || asked.current) return;
    asked.current = true;
    const t = setTimeout(() => { void showWay(); }, 0);
    return () => clearTimeout(t);
  }, [wantsWay, showWay]);

  // El botón de centrar va justo encima de la tarjeta de abajo.
  const centerBottom = insets.bottom + 194;
  const focus = !near || !spots.length ? null : route ? route.line.map((q) => ({ lat: q.latitude, lng: q.longitude })) : spots;
  return (
    <View style={{ flex: 1, backgroundColor: '#1c1030' }}>
      <SummerMap parties={parties} width={width} height={height} sel={sel} onSel={pick} zones={parties.flatMap((x) => x.boosts)}
        live={{
          focus, fly, line: route?.line ?? null,
          pad: focus ? { top: insets.top + 190, right: 60, bottom: insets.bottom + 220, left: 60 } : { top: insets.top + 204, right: 60, bottom: insets.bottom + 236, left: 60 },
          free: { left: 8, top: insets.top + 176, right: width - 8, bottom: height - insets.bottom - 200 },
          blocked: [{ left: width - 76, top: height - centerBottom - 52, right: width, bottom: height - centerBottom + 4 }],
        }} />
      <LinearGradient pointerEvents="none" colors={['rgba(18,10,30,1)', 'rgba(18,10,30,1)', 'rgba(18,10,30,0)']} locations={[0, 0.72, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: insets.top + 139 }} />
      <View style={{ position: 'absolute', left: 16, right: 16, top: insets.top + 6, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Round label="Volver" onPress={onBack}><ChevronLeft size={20} color="#fff" /></Round>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.1} style={{ ...heavy(), color: '#fff', fontSize: 20, lineHeight: 25 }}>Mapa Summer</Text>
          <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ color: MUTED, fontSize: 12.5 }}>Aquí tus pasos valen doble</Text>
        </View>
        <LocalImage source={LOGO} contentFit="contain" style={{ width: 92, height: 46 }} />
      </View>
      <View style={{ position: 'absolute', left: 16, right: 16, top: insets.top + 66, flexDirection: 'row', gap: 7 }}>
        {parties.map((x) => {
          const on = x.day === sel;
          return (
            <Press key={x.day} accessibilityRole="button" accessibilityLabel={`${x.weekday} ${x.day}, ${x.name}`} accessibilityState={{ selected: on }} onPress={() => pick(x.day)} haptic="selection" feedback="scale"
              style={{ flex: 1, borderRadius: 15, paddingVertical: 7, alignItems: 'center', opacity: !on && isPartyOver(x, now) ? 0.55 : 1, backgroundColor: on ? PINK : '#221933', borderWidth: 1, borderColor: on ? '#FF8CCB' : 'rgba(255,255,255,0.14)' }}>
              <Text allowFontScaling={false} style={{ color: on ? '#fff' : MUTED, fontSize: 11, fontWeight: '700' }}>{x.wd}</Text>
              <Text allowFontScaling={false} style={{ ...heavy(), color: '#fff', fontSize: 18, lineHeight: 22 }}>{x.day}</Text>
            </Press>
          );
        })}
      </View>
      {sale ? null : (
        <Press accessibilityRole="button" onPress={() => pick(SALE)} hitSlop={6}
          style={{ position: 'absolute', left: 16, top: insets.top + 130, flexDirection: 'row', gap: 6, alignItems: 'center', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: '#16101F', borderWidth: 1, borderColor: 'rgba(240,20,140,0.6)' }}>
          <ShoppingBag size={15} color="#FF7CC0" />
          <Text maxFontSizeMultiplier={1.15} style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>Punto de venta</Text>
        </Press>
      )}
      {/* Con todas a la vista no hace falta: para volver a encuadrarlas está el botón de centrar. */}
      {near ? (
        <Press accessibilityRole="button" onPress={() => { setNear(false); setWay(null); setFly((n) => n + 1); }} hitSlop={6}
          style={{ position: 'absolute', right: 16, top: insets.top + 130, flexDirection: 'row', gap: 6, alignItems: 'center', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: '#16101F', borderWidth: 1, borderColor: 'rgba(98,240,182,0.5)' }}>
          <MapIcon size={15} color={MINT} />
          <Text maxFontSizeMultiplier={1.15} style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>Ver todas</Text>
        </Press>
      ) : null}
      <Press accessibilityRole="button" accessibilityLabel={near ? 'Centrar el mapa en el lugar elegido' : 'Centrar el mapa en las fiestas'} onPress={() => setFly((n) => n + 1)} haptic="light" hitSlop={6}
        style={{ position: 'absolute', right: 20, bottom: centerBottom, width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 5 }}>
        <Locate size={22} color={colors.aquaDeep} />
      </Press>
      <SheetPager days={[...parties.map((x) => x.day), SALE]} sel={sel} bottom={insets.bottom + 12} onSel={pick}>
        {(day) => <PlaceSheet p={parties.find((x) => x.day === day) ?? null} now={now} way={day === sel ? way : null} onParty={onParty} onDouble={onDouble} onWay={() => { void showWay(); }} />}
      </SheetPager>
    </View>
  );
}

// Tarjetas de abajo del mapa: se deslizan de una fiesta a la siguiente (la última es la boletería) y asoma la de al lado.
// Al soltar, el mapa va a ese lugar; si el lugar se elige arriba o en el mapa, la tarjeta llega sola.
const SHEET_SIDE = 20;
const SHEET_GAP = 8;
function SheetPager({ days, sel, bottom, onSel, children }: { days: number[]; sel: number; bottom: number; onSel: (day: number) => void; children: (day: number) => ReactNode }) {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const ref = useRef<ScrollView>(null);
  const card = width - SHEET_SIDE * 2;
  const step = card + SHEET_GAP;
  const index = Math.max(0, days.indexOf(sel));
  const at = useRef(index);
  // Solo cuenta lo que mueve el dedo: el deslizamiento que hace la app también avisa cuando termina.
  const dragged = useRef(false);
  const rest = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hold = () => { if (rest.current) clearTimeout(rest.current); rest.current = null; };
  useEffect(() => hold, []);
  useEffect(() => {
    if (at.current === index) return;
    at.current = index;
    dragged.current = false;
    ref.current?.scrollTo({ x: index * step, animated: !reduced });
  }, [index, step, reduced]);
  const land = (x: number) => {
    hold();
    if (!dragged.current) return;
    dragged.current = false;
    const i = Math.min(days.length - 1, Math.max(0, Math.round(x / step)));
    if (i === at.current) return;
    at.current = i;
    buzz.selection();
    onSel(days[i]);
  };
  return (
    <ScrollView
      ref={ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={step}
      disableIntervalMomentum
      decelerationRate="fast"
      contentOffset={{ x: index * step, y: 0 }}
      // Android no siempre respeta contentOffset al abrir.
      onLayout={() => ref.current?.scrollTo({ x: at.current * step, animated: false })}
      onScrollBeginDrag={() => { hold(); dragged.current = true; }}
      // Si suelta el dedo ya quieto no hay envión que avise el final.
      onScrollEndDrag={(e) => { const x = e.nativeEvent.contentOffset.x; rest.current = setTimeout(() => land(x), 150); }}
      onMomentumScrollBegin={hold}
      onMomentumScrollEnd={(e) => land(e.nativeEvent.contentOffset.x)}
      style={{ position: 'absolute', left: 0, right: 0, bottom, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: SHEET_SIDE, gap: SHEET_GAP }}
    >
      {days.map((day) => (
        <View key={day} accessibilityElementsHidden={day !== sel} importantForAccessibility={day === sel ? 'auto' : 'no-hide-descendants'} style={{ width: card }}>{children(day)}</View>
      ))}
    </ScrollView>
  );
}

const wayInfo = (way: Way | null) => {
  if (!way) return null;
  if (way.status === 'ok') return way.route.label;
  return way.status === 'loading' ? 'Buscando el camino…' : way.status === 'sin_ubicacion' ? 'No vemos tu ubicación' : 'No pudimos trazar el camino';
};

// p null = la boletería.
function PlaceSheet({ p, now, way, onParty, onDouble, onWay }: { p: P | null; now: number; way: Way | null; onParty: (day: number) => void; onDouble: (b: BoostPlace[]) => void; onWay: () => void }) {
  const over = !!p && isPartyOver(p, now);
  const url = directionsUrl((way?.status === 'ok' ? way.route.to : null) ?? (p ? spotsOf(p)[0] : SALE_POINT) ?? {});
  const info = wayInfo(way);
  return (
    <View style={{ flex: 1, borderRadius: 28, padding: 14, backgroundColor: '#1A1228', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' }}>
      <Press accessibilityRole={p ? 'button' : undefined} disabled={!p} accessibilityLabel={p ? `${p.name}, ${p.venue ?? NO_VENUE}. Ver la fiesta` : `Punto de venta, ${SALE_POINT.address}, ${SALE_POINT.hours}`} onPress={() => { if (p) onParty(p.day); }} style={{ flexDirection: 'row', gap: 13, alignItems: 'center' }}>
        {p ? <DayBox p={p} size="sheet" /> : (
          <View style={{ width: 78, height: 78, borderRadius: 22, backgroundColor: 'rgba(240,20,140,0.16)', alignItems: 'center', justifyContent: 'center' }}><ShoppingBag size={32} color="#FF7CC0" /></View>
        )}
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Text numberOfLines={1} style={{ color: '#fff', fontSize: 20, lineHeight: 25, fontWeight: '800', flexShrink: 1 }}>{p ? p.name : 'Punto de venta'}</Text>
            {p && hasDouble(p) ? <X2 /> : null}
          </View>
          <SheetLine icon={<MapPin size={13} color={MUTED} />} text={!p ? SALE_POINT.address : over && !p.venue ? 'Ya pasó' : p.venue ?? NO_VENUE} />
          {info ? (
            <Text accessibilityLiveRegion="polite" numberOfLines={1} style={{ color: MINT, fontSize: 13.5, fontWeight: '800', marginTop: 2 }}>{info}</Text>
          ) : (
            <SheetLine icon={p ? <TShirt size={13} color={MUTED} /> : <Clock size={13} color={MUTED} />} text={p ? p.look : SALE_POINT.hours} />
          )}
        </View>
      </Press>
      <View style={{ flexDirection: 'row', gap: 9, marginTop: 13 }}>
        {p && isLive(p, now) ? <DoubleButton onPress={() => onDouble(p.boosts)} /> : over ? null : <BuyButton p={p} />}
        {url ? (
          <Press accessibilityRole="button" accessibilityLabel={way && way.status !== 'loading' ? 'Abrir en Google Maps' : `Cómo llegar a ${p ? p.venue : SALE_POINT.address}`} disabled={way?.status === 'loading'} haptic="light"
            onPress={() => { if (way && way.status !== 'loading') void openLink(url); else onWay(); }}
            style={{ ...pill, width: 136, flexGrow: over ? 1 : 0, backgroundColor: 'rgba(255,255,255,0.12)' }}>
            {way?.status === 'loading' ? <Spinner color="#fff" /> : <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{way ? 'Google Maps' : 'Cómo llegar'}</Text>}
          </Press>
        ) : null}
      </View>
    </View>
  );
}

function Row({ icon, title, sub, right, onPress }: { icon: ReactNode; title: string; sub: string; right?: string; onPress?: () => void }) {
  return (
    <Press accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={right ? `${right} a ${title}` : undefined} disabled={!onPress} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
      <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(98,240,182,0.13)' }}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#F0EBFA', fontSize: 14.5, fontWeight: '800' }}>{title}</Text>
        <Text style={{ color: '#B9AED9', fontSize: 12.5, lineHeight: 17 }}>{sub}</Text>
      </View>
      {right ? <Text style={{ color: MINT, fontSize: 13, fontWeight: '800' }}>{right}</Text> : null}
    </Press>
  );
}

export function SummerPartyScreen({ p, now, goers, people, onBack, onMap, onWay, onSale, onDouble }: { p: P; now: number; goers: Goer[] | null; people?: number; onBack: () => void; onMap: () => void; onWay: () => void; onSale: () => void; onDouble: (b: BoostPlace[]) => void }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const photo = p.guest === 'DJ Reek';
  const hero = photo ? Math.round(width * 1.037) : 270 + insets.top;
  const url = directionsUrl(p);
  const over = isPartyOver(p, now);
  const perK = (p.boosts[0]?.steps_per_point ?? 1000).toLocaleString('es-BO');
  const hours = p.boosts[0] ? `De ${boliviaTime(p.boosts[0].starts_at)} a ${boliviaTime(p.boosts[0].ends_at)}. ` : '';
  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 18 }}>
        <View style={{ height: hero, overflow: 'hidden', backgroundColor: photo ? BG : '#2B1168' }}>
          {photo ? (
            <LocalImage source={REEK} accessible accessibilityLabel="DJ Reek" contentFit="cover" style={{ width, height: hero }} />
          ) : (
            <>
              <View style={{ position: 'absolute', left: width / 2 - 175, top: insets.top - 47, width: 350, height: 350, borderRadius: 175, backgroundColor: '#4A22A6' }} />
              <LocalImage source={LOGO} accessible accessibilityLabel="Summer 26/27" contentFit="contain" style={{ position: 'absolute', top: insets.top + 60, left: (width - 290) / 2, width: 290, height: 141 }} />
            </>
          )}
          <LinearGradient colors={['rgba(22,16,31,0)', 'rgba(22,16,31,0)', BG]} locations={[0, 0.8, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        </View>
        <View style={{ paddingHorizontal: 20, paddingTop: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ backgroundColor: PINK, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 5 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12.5 }}>{p.weekday} {p.day} dic</Text></View>
            {hasDouble(p) ? <View style={{ backgroundColor: MINT, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 5 }}><Text style={{ color: INK, fontWeight: '800', fontSize: 12.5 }}>Pasos x2</Text></View> : null}
          </View>
          <Text accessibilityRole="header" style={{ ...heavy(), color: '#fff', fontSize: 28, lineHeight: 34, marginTop: 8 }}>{p.name}</Text>
          <Text style={{ color: MUTED, fontSize: 14, marginBottom: 14 }}>{p.guest ? `Con ${p.guest} · ` : ''}Summer Tarija</Text>
          {goers && !over ? <View style={{ marginTop: -14, marginBottom: 16 }}><GoingRow p={p} goers={goers} people={people} /></View> : null}
          <View style={{ gap: 11 }}>
            <Row icon={<MapPin size={18} color={MINT} />} title={p.venue ?? (over ? 'Ya pasó' : NO_VENUE)} sub={p.address ?? 'Tarija'} right={url ? 'Cómo llegar' : undefined} onPress={url ? onWay : undefined} />
            <Row icon={<TShirt size={18} color={MINT} />} title={p.look} sub={p.lookNote ?? 'Cómo ir vestido'} />
            {hasDouble(p) ? <Row icon={<Footprints size={18} color={MINT} />} title="Tus pasos valen doble" sub={`${hours}Cada ${perK} pasos ahí: 1 Punto extra, hasta ${p.boosts[0]?.max_points ?? 20}`} /> : null}
            {over ? null : <Row icon={<ShoppingBag size={18} color={MINT} />} title="Punto de venta" sub={`${SALE_POINT.address}\n${SALE_POINT.hours}`} right="Cómo llegar" onPress={onSale} />}
          </View>
          {isLive(p, now) ? <View style={{ flexDirection: 'row', marginTop: 16 }}><DoubleButton onPress={() => onDouble(p.boosts)} /></View> : null}
          {over ? null : (
            <Press accessibilityRole="link" onPress={() => buy(p)} haptic="light" style={{ ...pill, marginTop: isLive(p, now) ? 9 : 16, backgroundColor: isLive(p, now) ? '#5B31A3' : MINT }}>
              <WhatsApp size={18} color={isLive(p, now) ? '#fff' : INK} />
              <Text maxFontSizeMultiplier={1.15} style={{ color: isLive(p, now) ? '#fff' : INK, fontWeight: '800', fontSize: 15.5 }}>Comprar por WhatsApp</Text>
            </Press>
          )}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 13 }}>
            {NETS.map(({ name, Icon, open }) => (
              <Press key={name} accessibilityRole="link" accessibilityLabel={`${name} de Summer`} onPress={open} feedback="scale" style={{ flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 14, paddingVertical: 11, backgroundColor: '#2E2247' }}>
                <Icon size={17} color="#fff" />
                <Text maxFontSizeMultiplier={1.1} style={{ color: '#fff', fontSize: 12.5, fontWeight: '700' }}>{name}</Text>
              </Press>
            ))}
          </View>
          {spotsOf(p).length ? (
            <View style={{ marginTop: 18 }}>
              <MapCard parties={[p]} width={width - 42} height={p.spots ? 290 : 220} sel={p.day} zones={p.boosts} onOpen={onMap} />
            </View>
          ) : null}
        </View>
      </ScrollView>
      <View style={{ position: 'absolute', right: 16, top: insets.top + 6 }}>
        <Round label="Cerrar" onPress={onBack}><X size={18} color="#fff" /></Round>
      </View>
    </View>
  );
}
