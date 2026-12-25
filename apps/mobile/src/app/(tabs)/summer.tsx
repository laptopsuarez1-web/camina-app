import { useCallback, useState, type ReactNode } from 'react';
import { BackHandler, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useNow } from '@/components/boost/BoostCards';
import { useBoostSheet } from '@/components/boost/BoostSlots';
import { SummerHub, SummerMapScreen, SummerPartyScreen } from '@/components/summer/SummerScreens';
import { currentPosition, isBoostLive, useBoostPlaces, type BoostPlace } from '@/hooks/useBoosts';
import { useSummerCounts, useSummerGoing, useSummerNight } from '@/hooks/useSummer';
import { currentParty, nearest, withBoosts } from '@/lib/summer';
import { mountedViews, popView, pushView, type SummerView } from '@/lib/summer-stack';

// Con qué se entra. dia: 26 a 31, o «venta» para la boletería. ruta=1: el mapa dibuja solo cómo llegar.
// cerca=1: abre acercado a ese lugar. n: cambia en cada entrada, así siempre se empieza de cero.
type Params = { ver?: 'mapa' | 'fiesta'; dia?: string; ruta?: '1'; cerca?: '1'; n?: string };

export default function SummerScreen() {
  const { ver, dia, ruta, cerca, n } = useLocalSearchParams<Params>();
  const now = useNow();
  const sel = dia === 'venta' ? 0 : Number(dia) || currentParty(now).day;
  return <SummerStack key={[n, ver, dia, ruta, cerca].join('|')} first={{ ver: ver ?? 'pagina', sel, near: cerca === '1', way: ruta === '1' }} />;
}

// Una vista encima de la otra. La de abajo sigue armada tal como quedó, así al cerrar se vuelve al mismo punto.
function Layer({ top, fade, children }: { top: boolean; fade: boolean; children: ReactNode }) {
  return (
    <Animated.View entering={fade ? FadeIn.duration(160) : undefined} pointerEvents={top ? 'auto' : 'none'} accessibilityElementsHidden={!top} importantForAccessibility={top ? 'auto' : 'no-hide-descendants'}
      style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
      {children}
    </Animated.View>
  );
}

// Summer Tarija: la página, el mapa y cada fiesta se van apilando. Volver o la X sacan solo la de arriba; desde la
// primera se regresa a la pantalla desde la que se entró (Inicio o Eventos).
function SummerStack({ first }: { first: SummerView }) {
  const [views, setViews] = useState<SummerView[]>([first]);
  const now = useNow();
  const { data: places } = useBoostPlaces();
  const { data: goers = null } = useSummerGoing();
  const { data: counts = {} } = useSummerCounts();
  const { data: night = null } = useSummerNight(now);
  const { setOpen, modal } = useBoostSheet();
  const parties = withBoosts(places);
  // Con el doble prendido en varios lugares a la vez (la Welcome) se abre el que está más cerca.
  const openDouble = async (boosts: BoostPlace[]) => {
    const live = boosts.filter((b) => isBoostLive(b));
    if (live.length < 2) { if (live[0]) setOpen(live[0]); return; }
    const pos = await currentPosition(true);
    setOpen(pos ? nearest(live, { lat: pos.latitude, lng: pos.longitude }) : live[0]);
  };
  const open = (v: SummerView) => setViews((all) => pushView(all, v));
  const deep = views.length > 1;
  const back = useCallback(() => {
    if (deep) { setViews(popView); return; }
    if (router.canGoBack()) router.back(); else router.replace('/(tabs)/eventos');
  }, [deep]);
  useFocusEffect(useCallback(() => {
    if (!deep) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; });
    return () => sub.remove();
  }, [deep, back]));

  const draw = (v: SummerView, i: number) => {
    if (v.ver === 'mapa') {
      // El lugar elegido se guarda en la vista: si el mapa se arma de nuevo, abre en el mismo.
      const pick = (d: number) => setViews((all) => all.map((x, k) => (k === i ? { ...x, sel: d, near: true, way: false } : x)));
      return <SummerMapScreen parties={parties} now={now} sel={v.sel} zoomed={!!v.near} wantsWay={!!v.way} onSel={pick} onBack={back} onParty={(d) => open({ ver: 'fiesta', sel: d })} onDouble={openDouble} />;
    }
    if (v.ver === 'fiesta') {
      const p = parties.find((x) => x.day === v.sel) ?? parties[0];
      return <SummerPartyScreen p={p} now={now} goers={goers} people={counts[p.date]} onBack={back} onMap={() => open({ ver: 'mapa', sel: p.day, near: true })} onWay={() => open({ ver: 'mapa', sel: p.day, way: true })} onSale={() => open({ ver: 'mapa', sel: 0, near: true })} onDouble={openDouble} />;
    }
    return <SummerHub parties={parties} now={now} goers={goers} counts={counts} night={night} onBack={back} onMap={(d) => open({ ver: 'mapa', sel: d ?? currentParty(now).day, near: !!d })} onSale={() => open({ ver: 'mapa', sel: 0, near: true })} onParty={(d) => open({ ver: 'fiesta', sel: d })} />;
  };

  return (
    <View style={{ flex: 1 }}>
      {mountedViews(views).map((i) => <Layer key={i} top={i === views.length - 1} fade={i > 0}>{draw(views[i], i)}</Layer>)}
      {modal}
    </View>
  );
}
