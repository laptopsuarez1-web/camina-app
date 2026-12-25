// Mapa de las fiestas Summer: cada lugar con su círculo y su cartel, que se reacomodan solos al mover, acercar o girar.
// El completo (`live`) abre girado para que entren las bodegas del valle; en la página y en cada fiesta es una vista quieta.
import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { ShoppingBag } from '@/components/icons';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { Text } from '@/components/ui/Text';
import { heavy } from '@/components/ruta/heavy';
import { useMapReveal } from '@/components/ui/MapReveal';
import { BoostZone } from '@/components/canjes/MapExtras';
import type { BoostPlace } from '@/hooks/useBoosts';
import type { LatLng } from '@/lib/summer-route';
import { DARK_MAP_STYLE } from '@/constants/map-style';
import { SALE_POINT, fitCamera, spotsOf, toScreen, type Party } from '@/lib/summer';
import { BUBBLE, LABEL_H, placePins, type Box, type XY } from '@/lib/summer-labels';
import { INK, MINT, MUTED, PINK } from './colors';

const HEADING = -46;
const SMALL = 32;

function useTracking(key: string) {
  // El pin se deja actualizar un momento y después se congela (Google lo «fotografía»).
  const [tracking, setTracking] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- se vuelve a «fotografiar» el pin cuando cambia de color
    setTracking(true);
    const t = setTimeout(() => setTracking(false), 1000);
    return () => clearTimeout(t);
  }, [key]);
  return tracking;
}

function Bubble({ day, on = false }: { day: number; on?: boolean }) {
  return (
    <View style={{ width: SMALL, height: SMALL, borderRadius: SMALL / 2, backgroundColor: on ? MINT : PINK, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
      {day ? <Text allowFontScaling={false} style={{ ...heavy(), color: on ? INK : '#fff', fontSize: 12.5, lineHeight: 16 }}>{day}</Text> : <ShoppingBag size={15} color={on ? INK : '#fff'} />}
    </View>
  );
}

type Place = { id: string; day: number; lat: number; lng: number; name: string; sub: string };
type PinProps = { place: Place; on: boolean; onPress: () => void };
const at = (p: Place) => ({ latitude: p.lat, longitude: p.lng });
const labelW = (p: Place) => Math.round(Math.min(186, Math.max(76, p.name.length * 8.6 + 24, p.sub.length * 6 + 22)));

function PlaceBubble({ place, on, dx, dy, onPress }: PinProps & { dx: number; dy: number }) {
  const tracking = useTracking(String(on));
  return (
    <Marker coordinate={at(place)} anchor={{ x: 0.5 - dx / SMALL, y: 0.5 - dy / SMALL }} tracksViewChanges={tracking} zIndex={on ? 9 : 5} stopPropagation onPress={onPress} accessibilityLabel={`${place.name}, ${place.sub}`}>
      <Bubble day={place.day} on={on} />
    </Marker>
  );
}

function PlaceLabel({ place, on, x, y, onPress }: PinProps & { x: number; y: number }) {
  const tracking = useTracking(String(on));
  const w = labelW(place);
  return (
    <Marker coordinate={at(place)} anchor={{ x: 0.5 - x / w, y: 0.5 - y / LABEL_H }} tracksViewChanges={tracking} zIndex={on ? 8 : 4} stopPropagation onPress={onPress} accessibilityLabel={`${place.name}, ${place.sub}`}>
      <View style={{ width: w, height: LABEL_H, borderRadius: 13, justifyContent: 'center', paddingHorizontal: 10, backgroundColor: on ? MINT : '#2A1C42', borderWidth: 1, borderColor: on ? MINT : 'rgba(255,255,255,0.24)' }}>
        <Text allowFontScaling={false} numberOfLines={1} style={{ color: on ? INK : '#fff', fontWeight: '800', fontSize: 13, lineHeight: 17 }}>{place.name}</Text>
        <Text allowFontScaling={false} numberOfLines={1} style={{ color: on ? '#1c4a4a' : MUTED, fontWeight: '600', fontSize: 10.5, lineHeight: 14 }}>{place.sub}</Text>
      </View>
    </Marker>
  );
}

// Todos los lugares, cada discoteca de la Welcome por separado. `where` dice dónde cae cada uno en la pantalla.
const allPlaces = (parties: Party[]): Place[] => [
  ...parties.flatMap((p) => spotsOf(p).map((s) => (p.spots
    ? { id: `${p.day}-${s.name}`, day: p.day, lat: s.lat, lng: s.lng, name: s.name, sub: p.name }
    : { id: String(p.day), day: p.day, lat: s.lat, lng: s.lng, name: p.name, sub: p.venue ?? '' }))),
  { id: 'venta', day: 0, lat: SALE_POINT.lat, lng: SALE_POINT.lng, name: 'Punto de venta', sub: 'Entradas Summer' },
];

// De lejos las discotecas caen casi en el mismo punto: van juntas en un círculo que las nombra. Al acercarse se separan.
function visiblePlaces(parties: Party[], where: Record<string, XY>, sel: number | null): (Place & XY)[] {
  const all = allPlaces(parties).filter((p) => where[p.id]).map((p) => ({ ...p, ...where[p.id] }));
  const far = (a: XY, b: XY) => Math.hypot(a.x - b.x, a.y - b.y) >= BUBBLE + 2;
  const out: (Place & XY)[] = [];
  for (const p of parties) {
    const mine = all.filter((x) => x.day === p.day);
    if (mine.length < 2 || mine.every((a, i) => mine.slice(i + 1).every((b) => far(a, b)))) { out.push(...mine); continue; }
    const mid = (k: 'lat' | 'lng' | 'x' | 'y') => mine.reduce((n, m) => n + m[k], 0) / mine.length;
    out.push({ id: String(p.day), day: p.day, lat: mid('lat'), lng: mid('lng'), x: mid('x'), y: mid('y'), name: p.name, sub: mine.map((m) => m.name).join(' · ') });
  }
  const sale = all.find((x) => x.day === 0);
  // En las vistas quietas (sel null) la boletería no va: ahí solo importan las fiestas.
  if (sale && sel != null && (sel === 0 || out.every((p) => far(p, sale)))) out.push(sale);
  return out;
}

type Pad = { top: number; right: number; bottom: number; left: number };
type Props = {
  parties: Party[];
  width: number;
  height: number;
  // Fiesta elegida (0 es el punto de venta, null ninguna).
  sel: number | null;
  onSel: (day: number) => void;
  // Lo que se toca en el mapa completo. Sin esto es una vista quieta: tocarla llama a onSel.
  live?: {
    pad: Pad;
    // Qué se encuadra: todas las fiestas (null), el lugar elegido o el camino. Al cambiar, el mapa vuela hasta ahí.
    focus: { lat: number; lng: number }[] | null;
    line: LatLng[] | null;
    // Parte de la pantalla libre de botones, donde pueden ir los carteles.
    free: Box;
    // Botones que flotan dentro de esa parte.
    blocked: Box[];
    // Sube con cada toque: vuelve a encuadrar aunque sea el mismo lugar (por si se movió el mapa con los dedos).
    fly: number;
  };
  zones?: BoostPlace[];
};

const STILL_PAD: Pad = { top: 40, right: 44, bottom: 62, left: 44 };

// Si se corrige el lugar de una fiesta, el mapa se arma de nuevo y se vuelve a encuadrar.
export function SummerMap(props: Props) {
  return <SummerMapView key={props.parties.map((p) => `${p.lat},${p.lng}`).join('|')} {...props} />;
}

function SummerMapView(props: Props) {
  const { parties, width, height, sel, onSel, live, zones = [] } = props;
  const ref = useRef<MapView>(null);
  const { cover, onMapReady, onMapLoaded } = useMapReveal('#1c1030');
  const shown = parties.filter((p) => p.lat != null && p.lng != null);
  const heading = live ? HEADING : 0;
  const pad = live?.pad ?? STILL_PAD;
  const everyone = shown.flatMap(spotsOf);
  const cam = fitCamera(live?.focus ?? everyone, width, height, pad, heading);
  const [first] = useState(cam);
  // Hasta dónde se puede alejar: un poco más que las 6 fiestas juntas, o lo que pida un camino que viene de más lejos.
  // En iPhone los dos topes van siempre juntos: el mínimo solo cierra la app (tests/map-min-zoom.test.mts).
  const minZoom = Math.max(3, Math.floor(Math.min(fitCamera(everyone, width, height, pad, heading).zoom - 0.6, cam.zoom)));
  const target = `${cam.latitude},${cam.longitude},${cam.zoom},${live?.fly ?? 0}`;
  const flown = useRef(target);
  useEffect(() => {
    if (flown.current === target) return;
    flown.current = target;
    const [latitude, longitude, zoom] = target.split(',').map(Number);
    ref.current?.animateCamera({ center: { latitude, longitude }, zoom, heading, pitch: 0 }, { duration: 700 });
  }, [target, heading]);

  // Lo que va adentro del mapa se pone recién cuando está listo. En iPhone, si la cantidad de pines cambia antes, los que
  // estaban en espera quedan con la posición corrida y la app se cierra.
  const [ready, setReady] = useState(false);
  const places = allPlaces(shown);
  const [where, setWhere] = useState<Record<string, XY>>(() => Object.fromEntries(places.map((p) => [p.id, toScreen(p, first, width, height, heading)])));
  // Cada vez que el mapa se queda quieto se le pregunta dónde quedó cada lugar (también girado o inclinado) y se acomodan los carteles.
  const settle = async () => {
    const map = ref.current;
    if (!map) return;
    try {
      const pts = await Promise.all(places.map((p) => map.pointForCoordinate(at(p))));
      if (!pts.every((q) => Number.isFinite(q.x) && Number.isFinite(q.y))) return;
      setWhere(Object.fromEntries(places.map((p, i) => [p.id, pts[i]])));
    } catch { /* el mapa se cerró mientras contestaba */ }
  };
  const free = live?.free ?? { left: 8, top: 8, right: width - 8, bottom: height - 8 };
  const pins = visiblePlaces(shown, where, live ? sel : null);
  const spot = placePins(pins.map((p) => ({ id: p.id, x: p.x, y: p.y, labelW: labelW(p), first: p.day === sel })), free, live?.blocked);
  return (
    <View style={{ width, height, backgroundColor: '#1c1030' }}>
      <MapView
        ref={ref}
        provider={PROVIDER_GOOGLE}
        customMapStyle={DARK_MAP_STYLE}
        style={{ flex: 1 }}
        // En iPhone obliga a activar los toques si la vista viene reciclada de un mapa que los tenía apagados (igual que en Premios).
        pointerEvents={live && Platform.OS === 'ios' ? 'box-none' : undefined}
        {...(live ? { initialCamera: { center: { latitude: first.latitude, longitude: first.longitude }, zoom: first.zoom, heading, pitch: 0 } } : { initialRegion: { latitude: first.latitude, longitude: first.longitude, latitudeDelta: cam.longitudeDelta * 0.5, longitudeDelta: cam.longitudeDelta } })}
        onMapReady={() => { setReady(true); onMapReady(); }}
        onMapLoaded={onMapLoaded}
        {...(live ? { minZoomLevel: minZoom, maxZoomLevel: 20 } : null)}
        scrollEnabled={!!live}
        zoomEnabled={!!live}
        rotateEnabled={!!live}
        pitchEnabled={!!live}
        onRegionChangeComplete={live || Platform.OS === 'ios' ? settle : undefined}
        toolbarEnabled={false}
        showsCompass={false}
        showsMyLocationButton={false}
        showsUserLocation={!!live?.line}
        liteMode={!live && Platform.OS === 'android'}
        onPress={live ? undefined : () => onSel(0)}
      >
        {ready ? (
          <>
            {zones.map((z) => <BoostZone key={`z${z.id}`} place={z} />)}
            {live?.line ? <Polyline coordinates={live.line} strokeColor={MINT} strokeWidth={5} lineCap="round" lineJoin="round" zIndex={1} /> : null}
            {pins.map((p) => <PlaceBubble key={p.id} place={p} on={sel === p.day} dx={spot[p.id].dx} dy={spot[p.id].dy} onPress={() => onSel(p.day)} />)}
            {pins.map((p) => {
              const l = spot[p.id].label;
              // Al cambiar de lado el cartel se arma de nuevo, así no se ve cruzando por encima de su círculo.
              return l ? <PlaceLabel key={`${p.id}:${Math.sign(Math.round(l.x / 40))}:${Math.sign(Math.round(l.y / 24))}`} place={p} on={sel === p.day} x={l.x} y={l.y} onPress={() => onSel(p.day)} /> : null;
            })}
          </>
        ) : null}
      </MapView>
      {cover}
    </View>
  );
}
