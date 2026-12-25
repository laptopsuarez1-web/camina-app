import { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useNow } from '@/components/boost/BoostCards';
import { useBoostSheet } from '@/components/boost/BoostSlots';
import { SummerHub, SummerMapScreen, SummerPartyScreen } from '@/components/summer/SummerScreens';
import { currentPosition, isBoostLive, useBoostPlaces, type BoostPlace } from '@/hooks/useBoosts';
import { useSummerCounts, useSummerGoing, useSummerNight } from '@/hooks/useSummer';
import { currentParty, nearest, withBoosts } from '@/lib/summer';

// dia: 26 a 31, o «venta» para la boletería. ruta=1: el mapa dibuja solo cómo llegar. cerca=1: abre acercado a ese lugar.
// vuelve: la fiesta desde la que se abrió el mapa, para regresar a ella si quedó en la boletería.
type Params = { ver?: 'mapa' | 'fiesta'; dia?: string; desde?: 'mapa' | 'fiesta'; ruta?: '1'; cerca?: '1'; vuelve?: string };

// Summer Tarija. Las tres vistas (página, mapa y fiesta) se eligen con ?ver= para que Eventos pueda abrir directo el mapa.
export default function SummerScreen() {
  const { ver, dia, desde, ruta, cerca, vuelve } = useLocalSearchParams<Params>();
  const now = useNow();
  const { data: places } = useBoostPlaces();
  const { data: goers = null } = useSummerGoing();
  const { data: counts = {} } = useSummerCounts();
  const { data: night = null } = useSummerNight(now);
  const { setOpen, modal } = useBoostSheet();
  const parties = withBoosts(places);
  const sel = dia === 'venta' ? 0 : Number(dia) || currentParty(now).day;
  // Con el doble prendido en varios lugares a la vez (la Welcome) se abre el que está más cerca.
  const openDouble = async (boosts: BoostPlace[]) => {
    const live = boosts.filter((b) => isBoostLive(b));
    if (live.length < 2) { if (live[0]) setOpen(live[0]); return; }
    const pos = await currentPosition(true);
    setOpen(pos ? nearest(live, { lat: pos.latitude, lng: pos.longitude }) : live[0]);
  };
  const go = (p: Params) => router.setParams({ ver: undefined, dia: undefined, desde: undefined, ruta: undefined, cerca: undefined, vuelve: undefined, ...p });
  // «Volver» desde el mapa abierto en Eventos regresa a la página de Summer, y de ahí a la pantalla anterior.
  const back = useCallback(() => {
    if (!ver) return router.canGoBack() ? router.back() : router.replace('/(tabs)/eventos');
    router.setParams({ ver: desde, dia: desde ? (dia === 'venta' ? vuelve : dia) : undefined, desde: undefined, ruta: undefined, cerca: undefined, vuelve: undefined });
  }, [ver, desde, dia, vuelve]);
  useFocusEffect(useCallback(() => {
    if (!ver) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; });
    return () => sub.remove();
  }, [ver, back]));

  return (
    <>
      {ver === 'mapa' ? (
        <SummerMapScreen parties={parties} now={now} sel={sel} zoomed={cerca === '1' || desde === 'mapa'} wantsWay={ruta === '1'} onSel={(d) => router.setParams({ dia: d ? String(d) : 'venta' })} onBack={back} onParty={(d) => go({ ver: 'fiesta', dia: String(d), desde: 'mapa' })} onDouble={openDouble} />
      ) : ver === 'fiesta' ? (
        <SummerPartyScreen p={parties.find((p) => p.day === sel) ?? parties[0]} now={now} goers={goers} people={counts[parties.find((p) => p.day === sel)?.date ?? '']} onBack={back} onMap={() => go({ ver: 'mapa', dia: String(sel), cerca: '1', desde: 'fiesta', vuelve: String(sel) })} onWay={() => go({ ver: 'mapa', dia: String(sel), ruta: '1', desde: 'fiesta', vuelve: String(sel) })} onSale={() => go({ ver: 'mapa', dia: 'venta', cerca: '1', desde: 'fiesta', vuelve: String(sel) })} onDouble={openDouble} />
      ) : (
        <SummerHub parties={parties} now={now} goers={goers} counts={counts} night={night} onBack={back} onMap={(d) => go({ ver: 'mapa', dia: d ? String(d) : undefined, cerca: d ? '1' : undefined })} onSale={() => go({ ver: 'mapa', dia: 'venta', cerca: '1' })} onParty={(d) => go({ ver: 'fiesta', dia: String(d) })} />
      )}
      {modal}
    </>
  );
}
