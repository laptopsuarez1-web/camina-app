// Fondo de las tarjetas de Pasos dobles: el mapa oscuro de la ciudad centrado en el lugar, con la zona x2 dibujada
// (la forma exacta del lugar si la tiene, o un círculo, en menta punteado) y un pin "x2" en el medio.
// Mismo mapa que la Ruta del mes, sin gestos.
import { Platform, View } from 'react-native';
import MapView, { Circle, Marker, Polygon, PROVIDER_GOOGLE } from 'react-native-maps';
import Svg, { Polygon as SvgPolygon } from 'react-native-svg';
import { Text } from '@/components/ui/Text';
import { heavy } from '@/components/ruta/heavy';
import { DARK_MAP_STYLE } from '@/constants/map-style';
import { City3D, Standing } from '@/components/map3d/City3D';
import { inCity, MAP_BG } from '@/components/map3d/camera';
import { useMapReveal } from '@/components/ui/MapReveal';
import type { BoostPlace } from '@/hooks/useBoosts';

const MINT = '#62F0B6';

// Metros por píxel del mapa a ese zoom y latitud.
const mPerPx = (lat: number, zoom: number) => (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;

// Círculo de la zona x2, en coordenadas.
function circle(lat: number, lng: number, radius: number): [number, number][] {
  const dLat = radius / 111320;
  const dLng = dLat / Math.cos((lat * Math.PI) / 180);
  return Array.from({ length: 48 }, (_, i) => { const a = (i / 24) * Math.PI; return [lat + dLat * Math.sin(a), lng + dLng * Math.cos(a)]; });
}

function fitZoom(area: [number, number][], px: number) {
  const lats = area.map((p) => p[0]);
  const lngs = area.map((p) => p[1]);
  const lat = (Math.max(...lats) + Math.min(...lats)) / 2;
  const h = (Math.max(...lats) - Math.min(...lats)) * 111320;
  const w = (Math.max(...lngs) - Math.min(...lngs)) * 111320 * Math.cos((lat * Math.PI) / 180);
  return Math.floor(Math.log2((156543.03392 * Math.cos((lat * Math.PI) / 180)) / (Math.max(w, h, 1) / px)));
}

export function BoostPin({ size = 40 }: { size?: number }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: MINT, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#fff', shadowColor: MINT, shadowOpacity: 0.7, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 6 }}>
        <Text style={{ ...heavy(), color: '#14093a', fontSize: size * 0.38, lineHeight: size * 0.46 }}>x2</Text>
      </View>
      <View style={{ width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: '#fff', marginTop: -1 }} />
    </View>
  );
}

export function BoostZoneMap({ place, padBottom = 0, zoom: baseZoom = 16, pinSize = 40 }: { place: Pick<BoostPlace, 'lat' | 'lng' | 'radius_m' | 'area'>; padBottom?: number; zoom?: number; pinSize?: number }) {
  const area = place.area && place.area.length >= 3 ? place.area : null;
  // Una forma exacta (una plaza) es chica: más de cerca para que se vea bien, pero sin pasarse si es larga (un parque):
  // la forma entera tiene que entrar en unos 220 puntos de ancho.
  const zoom = area ? Math.min(baseZoom + 1, fitZoom(area, 220)) : baseZoom;
  // Con forma, el pin va arriba de la plaza (en el punto más al norte) para no taparla.
  const pin = area ? area.reduce((a, b) => (b[0] > a[0] ? b : a)) : ([place.lat, place.lng] as [number, number]);
  const mpp = mPerPx(place.lat, zoom);
  // El centro del mapa baja un poco para que la zona quede arriba del texto de la tarjeta.
  const shiftLat = ((padBottom / 2) * mpp) / 111320;
  // Con forma, el mapa sube un poco más para que el pin de arriba de la plaza también entre.
  const center = { lat: place.lat - shiftLat + (area ? (Math.max(pinSize * 0.6, 34) * mpp) / 111320 : 0), lng: place.lng };
  const { cover, onMapReady, onMapLoaded } = useMapReveal(MAP_BG);
  if (Platform.OS === 'web' || inCity(place.lat, place.lng)) {
    // El contorno se dibuja punto por punto sobre el mapa inclinado: la zona queda acostada en el piso.
    const ring = area ?? circle(place.lat, place.lng, place.radius_m);
    return (
      <View pointerEvents="none" style={{ position: 'absolute', inset: 0 }}>
        <City3D
          fit={{ points: [...ring, pin].map(([latitude, longitude]) => ({ latitude, longitude })), pad: { top: 64 + pinSize, right: 56, bottom: Math.max(28, 28 + padBottom), left: 56 }, maxZoom: baseZoom + 1 }}
          overlay={(project) => {
            const pts = ring.map(([la, ln]) => { const q = project(la, ln); return `${q.x},${q.y}`; }).join(' ');
            return (
              <>
                <Svg style={{ position: 'absolute', left: 0, top: 0 }} width="100%" height="100%">
                  <SvgPolygon points={pts} fill="rgba(98,240,182,0.2)" stroke="rgba(98,240,182,0.22)" strokeWidth={10} strokeLinejoin="round" />
                  <SvgPolygon points={pts} fill="none" stroke="rgba(98,240,182,0.95)" strokeWidth={2} strokeDasharray="8 6" strokeLinejoin="round" />
                </Svg>
                <Standing at={project(pin[0], pin[1])} width={pinSize} height={pinSize + 7}>
                  <BoostPin size={pinSize} />
                </Standing>
              </>
            );
          }}
        />
      </View>
    );
  }
  const delta = (place.radius_m * (area ? 3.5 : 5.5)) / 111320;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0 }}>
      <MapView
        provider={PROVIDER_GOOGLE}
        style={{ flex: 1 }}
        customMapStyle={DARK_MAP_STYLE}
        initialRegion={{ latitude: center.lat, longitude: center.lng, latitudeDelta: delta, longitudeDelta: delta }}
        onMapReady={onMapReady}
        onMapLoaded={onMapLoaded}
        scrollEnabled={false}
        zoomEnabled={false}
        pitchEnabled={false}
        rotateEnabled={false}
        toolbarEnabled={false}
        liteMode={Platform.OS === 'android'}
      >
        {area ? (
          <Polygon coordinates={area.map(([latitude, longitude]) => ({ latitude, longitude }))} strokeColor="rgba(98,240,182,0.85)" fillColor="rgba(98,240,182,0.16)" strokeWidth={2} lineDashPattern={[8, 6]} />
        ) : (
          <Circle center={{ latitude: place.lat, longitude: place.lng }} radius={place.radius_m} strokeColor="rgba(98,240,182,0.8)" fillColor="rgba(98,240,182,0.14)" strokeWidth={2} lineDashPattern={[8, 6]} />
        )}
        <Marker coordinate={{ latitude: pin[0], longitude: pin[1] }} anchor={{ x: 0.5, y: 1 }} tracksViewChanges={false}>
          <BoostPin size={pinSize} />
        </Marker>
      </MapView>
      {cover}
    </View>
  );
}
