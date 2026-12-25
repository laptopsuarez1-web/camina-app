import { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useNow } from '@/components/boost/BoostCards';
import { useBoostSheet } from '@/components/boost/BoostSlots';
import { SummerHub, SummerMapScreen, SummerPartyScreen } from '@/components/summer/SummerScreens';
import { useBoostPlaces } from '@/hooks/useBoosts';
import { currentParty, withBoosts } from '@/lib/summer';

type Params = { ver?: 'mapa' | 'fiesta'; dia?: string; desde?: 'mapa' };

// Summer Tarija. Las tres vistas (página, mapa y fiesta) se eligen con ?ver= para que Eventos pueda abrir directo el mapa.
export default function SummerScreen() {
  const { ver, dia, desde } = useLocalSearchParams<Params>();
  const now = useNow();
  const { data: places } = useBoostPlaces();
  const { setOpen, modal } = useBoostSheet();
  const parties = withBoosts(places);
  const sel = Number(dia) || currentParty(now).day;
  const go = (p: Params) => router.setParams({ ver: undefined, dia: undefined, desde: undefined, ...p });
  // «Volver» desde el mapa abierto en Eventos regresa a la página de Summer, y de ahí a la pantalla anterior.
  const back = useCallback(() => {
    if (!ver) return router.canGoBack() ? router.back() : router.replace('/(tabs)/eventos');
    router.setParams({ ver: desde, dia: desde ? dia : undefined, desde: undefined });
  }, [ver, desde, dia]);
  useFocusEffect(useCallback(() => {
    if (!ver) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; });
    return () => sub.remove();
  }, [ver, back]));

  return (
    <>
      {ver === 'mapa' ? (
        <SummerMapScreen parties={parties} now={now} sel={sel} onSel={(d) => router.setParams({ dia: String(d) })} onBack={back} onParty={(d) => go({ ver: 'fiesta', dia: String(d), desde: 'mapa' })} onDouble={setOpen} />
      ) : ver === 'fiesta' ? (
        <SummerPartyScreen p={parties.find((p) => p.day === sel) ?? parties[0]} now={now} onBack={back} onDouble={setOpen} />
      ) : (
        <SummerHub parties={parties} now={now} onBack={back} onMap={() => go({ ver: 'mapa' })} onParty={(d) => go({ ver: 'fiesta', dia: String(d) })} />
      )}
      {modal}
    </>
  );
}
