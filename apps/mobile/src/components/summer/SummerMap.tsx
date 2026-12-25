// Mapa de las fiestas Summer. Chico (en la página): un círculo con el día. Grande: cartel con día, nombre y lugar unido
// a su punto x2, con la ciudad girada para que las bodegas del valle entren sin encimar los carteles.
import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { Text } from '@/components/ui/Text';
import { heavy } from '@/components/ruta/heavy';
import { useMapReveal } from '@/components/ui/MapReveal';
import { BoostZone } from '@/components/canjes/MapExtras';
import type { BoostPlace } from '@/hooks/useBoosts';
import type { LatLng } from '@/lib/summer-route';
import { DARK_MAP_STYLE } from '@/constants/map-style';
import { SALE_POINT, fitCamera, type Party } from '@/lib/summer';
import { INK, MINT, PINK } from './colors';

type Side = 'up' | 'down' | 'left' | 'right';
const SIDE: Record<number, Side> = { 26: 'left', 27: 'left', 28: 'down', 29: 'up', 30: 'right', 31: 'up' };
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

function PartyCard({ p, on, side, sub }: { p: Party; on: boolean; side: Side; sub: string | null }) {
  const flat = side === 'left' || side === 'right';
  const card = (
    <View key="card" style={{ width: CARD_W, height: CARD_H, borderRadius: 13, overflow: 'hidden', flexDirection: 'row', backgroundColor: on ? MINT : '#fff' }}>
      <View style={{ width: 39, backgroundColor: PINK, alignItems: 'center', justifyContent: 'center' }}>
        <Text allowFontScaling={false} style={{ color: '#fff', fontSize: 9.5, lineHeight: 11, fontWeight: '700' }}>{p.wd}</Text>
        <Text allowFontScaling={false} style={{ ...heavy(), color: '#fff', fontSize: 18, lineHeight: 21 }}>{p.day}</Text>
      </View>
      <View style={{ flex: 1, justifyContent: 'center', paddingLeft: 9, paddingRight: 4 }}>
        <Text allowFontScaling={false} numberOfLines={1} style={{ color: INK, fontWeight: '800', fontSize: 13, lineHeight: 17 }}>{p.name}</Text>
        <Text allowFontScaling={false} numberOfLines={1} style={{ color: on ? '#1c4a4a' : '#6a5c8c', fontWeight: '600', fontSize: 10.5, lineHeight: 14 }}>{sub}</Text>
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

// En el mapa chico la Welcome va corrida: sus discotecas están al lado del hotel de la Pool Party.
const smallAnchor = (day: number) => (day === 26 ? { x: 1.2, y: 0.1 } : { x: 0.5, y: 0.5 });

function PartyMarker({ p, on, big, near, onPress }: { p: Party; on: boolean; big: boolean; near: boolean; onPress: () => void }) {
  // El pin se deja actualizar un momento y después se congela (Google lo «fotografía»). Al elegirlo cambia de color.
  const [tracking, setTracking] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- se vuelve a «fotografiar» el pin cuando cambia de color o de lugar
    setTracking(true);
    const t = setTimeout(() => setTracking(false), 1000);
    return () => clearTimeout(t);
  }, [on, p.venue, near]);
  const sub = p.spots ? (near ? p.spots[0].name : `${p.spots.length} discotecas`) : p.venue;
  const side = SIDE[p.day];
  return (
    <Marker
      coordinate={{ latitude: p.lat!, longitude: p.lng! }}
      anchor={big ? cardAnchor(side) : smallAnchor(p.day)}
      tracksViewChanges={tracking}
      zIndex={on ? 9 : 2}
      stopPropagation
      onPress={onPress}
      accessibilityLabel={`${p.name}, ${p.weekday} ${p.day}, ${p.venue}`}
    >
      {big ? <PartyCard p={p} on={on} side={side} sub={sub} /> : <DayDot day={p.day} />}
    </Marker>
  );
}

// Etiqueta chica a la izquierda de su punto: la boletería y las otras discotecas de la Welcome.
const LABEL_W = 104;
function LabelMarker({ lat, lng, text, onPress }: { lat: number; lng: number; text: string; onPress: () => void }) {
  const [tracking, setTracking] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setTracking(false), 1000);
    return () => clearTimeout(t);
  }, []);
  return (
    <Marker coordinate={{ latitude: lat, longitude: lng }} anchor={{ x: 1 - 7 / (LABEL_W + 20), y: 0.5 }} tracksViewChanges={tracking} zIndex={3} stopPropagation onPress={onPress} accessibilityLabel={text}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: LABEL_W, height: 26, borderRadius: 13, backgroundColor: PINK, alignItems: 'center', justifyContent: 'center' }}>
          <Text allowFontScaling={false} style={{ color: '#fff', fontWeight: '800', fontSize: 11, lineHeight: 14 }}>{text}</Text>
        </View>
        <View style={{ width: 6, height: 2.5, backgroundColor: '#fff' }} />
        <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: PINK, borderWidth: 2, borderColor: '#fff' }} />
      </View>
    </Marker>
  );
}

type Pad = { top: number; right: number; bottom: number; left: number };
type Props = { parties: Party[]; width: number; height: number; onSel: (day: number) => void } & (
  | { big?: false }
  | {
      big: true;
      sel: number;
      onSale: () => void;
      pad: Pad;
      // Qué se encuadra: todas las fiestas (null), el lugar elegido o el camino. Al cambiar, el mapa vuela hasta ahí.
      focus: { lat: number; lng: number }[] | null;
      line: LatLng[] | null;
      zones: BoostPlace[];
    }
);

// Si se corrige el lugar de una fiesta, el mapa se arma de nuevo y se vuelve a encuadrar.
export function SummerMap(props: Props) {
  return <SummerMapView key={props.parties.map((p) => `${p.lat},${p.lng}`).join('|')} {...props} />;
}

function SummerMapView(props: Props) {
  const { parties, width, height, onSel, big = false } = props;
  const ref = useRef<MapView>(null);
  const { cover, onMapReady, onMapLoaded } = useMapReveal('#1c1030');
  const shown = parties.filter((p) => p.lat != null && p.lng != null);
  const heading = big ? HEADING : 0;
  const pad = props.big ? props.pad : { top: 40, right: 44, bottom: 62, left: 44 };
  const points = (props.big && props.focus) || shown.map((p) => ({ lat: p.lat!, lng: p.lng! }));
  const cam = fitCamera(points, width, height, pad, heading);
  const camera = { center: { latitude: cam.latitude, longitude: cam.longitude }, zoom: cam.zoom, heading, pitch: 0 };
  const [first] = useState(camera);
  const target = `${cam.latitude},${cam.longitude},${cam.zoom}`;
  const flown = useRef(target);
  useEffect(() => {
    if (flown.current === target) return;
    flown.current = target;
    const [latitude, longitude, zoom] = target.split(',').map(Number);
    ref.current?.animateCamera({ center: { latitude, longitude }, zoom, heading, pitch: 0 }, { duration: 700 });
  }, [target, heading]);
  return (
    <View style={{ width, height, backgroundColor: '#1c1030' }}>
      <MapView
        ref={ref}
        provider={PROVIDER_GOOGLE}
        customMapStyle={DARK_MAP_STYLE}
        style={{ flex: 1 }}
        // En iPhone obliga a activar los toques si la vista viene reciclada de un mapa que los tenía apagados (igual que en Premios).
        pointerEvents={big && Platform.OS === 'ios' ? 'box-none' : undefined}
        {...(big ? { initialCamera: first } : { initialRegion: { ...first.center, latitudeDelta: cam.longitudeDelta * 0.5, longitudeDelta: cam.longitudeDelta } })}
        onMapReady={onMapReady}
        onMapLoaded={onMapLoaded}
        scrollEnabled={big}
        zoomEnabled={big}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        showsCompass={false}
        showsMyLocationButton={false}
        showsUserLocation={props.big ? !!props.line : false}
        liteMode={!big && Platform.OS === 'android'}
        onPress={big ? undefined : () => onSel(0)}
      >
        {props.big ? props.zones.map((z) => <BoostZone key={`z${z.id}`} place={z} />) : null}
        {props.big && props.line ? <Polyline coordinates={props.line} strokeColor={MINT} strokeWidth={5} lineCap="round" lineJoin="round" zIndex={1} /> : null}
        {shown.map((p) => (
          <PartyMarker key={p.day} p={p} big={big} on={props.big ? props.sel === p.day : false} near={props.big ? !!props.focus : false} onPress={() => onSel(p.day)} />
        ))}
        {/* De lejos el centro queda muy junto: la boletería y las otras discotecas aparecen al acercarse. */}
        {props.big && props.focus ? <LabelMarker lat={SALE_POINT.lat} lng={SALE_POINT.lng} text="Punto de venta" onPress={props.onSale} /> : null}
        {props.big && props.focus ? shown.flatMap((p) => (p.spots ?? []).slice(1).map((s) => <LabelMarker key={s.name} lat={s.lat} lng={s.lng} text={s.name} onPress={() => onSel(p.day)} />)) : null}
      </MapView>
      {cover}
    </View>
  );
}
