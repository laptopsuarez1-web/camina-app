// Mapa de las fiestas Summer. Chico (en la página): un círculo con el día. Grande: cartel con día, nombre y lugar unido
// a su punto x2, con la ciudad girada para que las bodegas del valle entren sin encimar los carteles.
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { Text } from '@/components/ui/Text';
import { heavy } from '@/components/ruta/heavy';
import { useMapReveal } from '@/components/ui/MapReveal';
import { DARK_MAP_STYLE } from '@/constants/map-style';
import { SALE_POINT, fitCamera, type Party } from '@/lib/summer';
import { INK, MINT, PINK } from './colors';

type Side = 'up' | 'down' | 'left' | 'right';
const SIDE: Record<number, Side> = { 26: 'right', 27: 'left', 28: 'down', 29: 'up', 30: 'right', 31: 'up' };
const HEADING = -46;
const CARD_W = 150;
const CARD_H = 42;
const STEM = 13;
const DOT = 26;
const SMALL = 32;

function DayDot({ day }: { day: number }) {
  return (
    <View style={{ width: SMALL, height: SMALL, borderRadius: SMALL / 2, backgroundColor: PINK, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
      <Text allowFontScaling={false} style={{ ...heavy(), color: '#fff', fontSize: 12.5, lineHeight: 16 }}>{day}</Text>
    </View>
  );
}

function PartyCard({ p, on, side }: { p: Party; on: boolean; side: Side }) {
  const flat = side === 'left' || side === 'right';
  const card = (
    <View key="card" style={{ width: CARD_W, height: CARD_H, borderRadius: 13, overflow: 'hidden', flexDirection: 'row', backgroundColor: on ? MINT : '#fff' }}>
      <View style={{ width: 39, backgroundColor: PINK, alignItems: 'center', justifyContent: 'center' }}>
        <Text allowFontScaling={false} style={{ color: '#fff', fontSize: 9.5, lineHeight: 11, fontWeight: '700' }}>{p.wd}</Text>
        <Text allowFontScaling={false} style={{ ...heavy(), color: '#fff', fontSize: 18, lineHeight: 21 }}>{p.day}</Text>
      </View>
      <View style={{ flex: 1, justifyContent: 'center', paddingLeft: 9, paddingRight: 4 }}>
        <Text allowFontScaling={false} numberOfLines={1} style={{ color: INK, fontWeight: '800', fontSize: 13, lineHeight: 17 }}>{p.name}</Text>
        <Text allowFontScaling={false} numberOfLines={1} style={{ color: on ? '#1c4a4a' : '#6a5c8c', fontWeight: '600', fontSize: 10.5, lineHeight: 14 }}>{p.venue}</Text>
      </View>
    </View>
  );
  const line = <View key="line" style={{ width: flat ? STEM : 2.5, height: flat ? 2.5 : STEM, backgroundColor: on ? MINT : '#fff' }} />;
  const dot = (
    <View key="dot" style={{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: MINT, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
      <Text allowFontScaling={false} style={{ ...heavy(), color: INK, fontSize: 10, lineHeight: 13 }}>x2</Text>
    </View>
  );
  const parts = side === 'up' || side === 'left' ? [card, line, dot] : [dot, line, card];
  return <View style={{ alignItems: 'center', flexDirection: flat ? 'row' : 'column' }}>{parts}</View>;
}

// El punto del mapa cae en el medio del círculo x2, esté el cartel arriba, abajo o al costado.
function cardAnchor(side: Side) {
  const total = (side === 'left' || side === 'right' ? CARD_W : CARD_H) + STEM + DOT;
  const near = DOT / 2 / total;
  if (side === 'right') return { x: near, y: 0.5 };
  if (side === 'left') return { x: 1 - near, y: 0.5 };
  return { x: 0.5, y: side === 'down' ? near : 1 - near };
}

function PartyMarker({ p, on, big, shifted, onPress }: { p: Party; on: boolean; big: boolean; shifted: boolean; onPress: () => void }) {
  // El pin se deja actualizar un momento y después se congela (Google lo «fotografía»). Al elegirlo cambia de color.
  const [tracking, setTracking] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- se vuelve a «fotografiar» el pin cuando cambia de color o de lugar
    setTracking(true);
    const t = setTimeout(() => setTracking(false), 1000);
    return () => clearTimeout(t);
  }, [on, p.venue]);
  const side = SIDE[p.day];
  return (
    <Marker
      coordinate={{ latitude: p.lat!, longitude: p.lng! }}
      anchor={big ? cardAnchor(side) : { x: shifted ? -0.4 : 0.5, y: 0.5 }}
      tracksViewChanges={tracking}
      zIndex={on ? 9 : 2}
      stopPropagation
      onPress={onPress}
      accessibilityLabel={`${p.name}, ${p.weekday} ${p.day}, ${p.venue}`}
    >
      {big ? <PartyCard p={p} on={on} side={side} /> : <DayDot day={p.day} />}
    </Marker>
  );
}

// Boletería: etiqueta chica a la izquierda de su punto, para no tapar las fiestas del centro.
const SALE_W = 104;
function SaleMarker({ onPress }: { onPress: () => void }) {
  const [tracking, setTracking] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setTracking(false), 1000);
    return () => clearTimeout(t);
  }, []);
  return (
    <Marker coordinate={{ latitude: SALE_POINT.lat, longitude: SALE_POINT.lng }} anchor={{ x: 1 - 7 / (SALE_W + 20), y: 0.5 }} tracksViewChanges={tracking} zIndex={1} stopPropagation onPress={onPress} accessibilityLabel="Punto de venta de entradas. Cómo llegar">
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: SALE_W, height: 26, borderRadius: 13, backgroundColor: PINK, alignItems: 'center', justifyContent: 'center' }}>
          <Text allowFontScaling={false} style={{ color: '#fff', fontWeight: '800', fontSize: 11, lineHeight: 14 }}>Punto de venta</Text>
        </View>
        <View style={{ width: 6, height: 2.5, backgroundColor: '#fff' }} />
        <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: PINK, borderWidth: 2, borderColor: '#fff' }} />
      </View>
    </Marker>
  );
}

type Props = { parties: Party[]; width: number; height: number; onSel: (day: number) => void } & (
  | { big?: false }
  | { big: true; sel: number; onSale: () => void; pad: { top: number; right: number; bottom: number; left: number } }
);

export function SummerMap(props: Props) {
  const { parties, width, height, onSel, big = false } = props;
  const { cover, onMapReady, onMapLoaded } = useMapReveal('#1c1030');
  const shown = parties.filter((p) => p.lat != null && p.lng != null);
  const heading = big ? HEADING : 0;
  const pad = props.big ? props.pad : { top: 40, right: 44, bottom: 62, left: 44 };
  const cam = fitCamera(shown.map((p) => ({ lat: p.lat!, lng: p.lng! })), width, height, pad, heading);
  const center = { latitude: cam.latitude, longitude: cam.longitude };
  // Dos fiestas en el mismo lugar: en el mapa chico la segunda va al costado de la primera.
  const shifted = (p: Party) => shown.some((o) => o.day > p.day && Math.abs(o.lat! - p.lat!) < 0.002 && Math.abs(o.lng! - p.lng!) < 0.002);
  return (
    <View style={{ width, height, backgroundColor: '#1c1030' }}>
      <MapView
        // Si se corrige el lugar de una fiesta, se vuelve a encuadrar.
        key={shown.map((p) => `${p.lat},${p.lng}`).join('|')}
        provider={PROVIDER_GOOGLE}
        customMapStyle={DARK_MAP_STYLE}
        style={{ flex: 1 }}
        {...(big
          ? { initialCamera: { center, zoom: cam.zoom, heading, pitch: 0 } }
          : { initialRegion: { ...center, latitudeDelta: cam.longitudeDelta * 0.5, longitudeDelta: cam.longitudeDelta } })}
        onMapReady={onMapReady}
        onMapLoaded={onMapLoaded}
        scrollEnabled={big}
        zoomEnabled={big}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        showsCompass={false}
        liteMode={!big && Platform.OS === 'android'}
        onPress={big ? undefined : () => onSel(shown[0].day)}
      >
        {shown.map((p) => (
          <PartyMarker key={p.day} p={p} big={big} on={props.big ? props.sel === p.day : false} shifted={shifted(p)} onPress={() => onSel(p.day)} />
        ))}
        {props.big ? <SaleMarker onPress={props.onSale} /> : null}
      </MapView>
      {cover}
    </View>
  );
}
