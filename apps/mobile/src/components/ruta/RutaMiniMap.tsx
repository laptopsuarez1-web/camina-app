import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { DARK_MAP_STYLE } from '@/constants/map-style';
import { MysteryPin, RutaPin } from './RutaPin';
import { sideBySide } from './RouteLine';
import { City3D, Standing } from '@/components/map3d/City3D';
import { inCity, MAP_BG } from '@/components/map3d/camera';
import { useMapReveal } from '@/components/ui/MapReveal';

type Place = { name: string; logo_url: string | null; lat: number | null; lng: number | null };

// Lugares de respaldo para la vista previa web (ahí no hay mapa).
// Lejos de las esquinas de arriba (ahí van los botones de volver y ?).
const SPOTS = [[0.22, 0.22], [0.5, 0.12], [0.4, 0.38], [0.74, 0.3], [0.08, 0.46], [0.58, 0.5], [0.3, 0.6], [0.66, 0.08], [0.86, 0.52]];
// Centro de la ciudad (Plaza Luis de Fuentes, Tarija). Si los locales están en otra ciudad se usa el centro de ellos.
const CITY_CENTER = { lat: -21.5355, lng: -64.7296 };
function cityCenter(places: Place[]) {
  const real = places.filter((p) => p.lat != null && p.lng != null);
  if (!real.length) return CITY_CENTER;
  const lat = real.reduce((a, p) => a + p.lat!, 0) / real.length;
  const lng = real.reduce((a, p) => a + p.lng!, 0) / real.length;
  const far = Math.abs(lat - CITY_CENTER.lat) > 0.08 || Math.abs(lng - CITY_CENTER.lng) > 0.08;
  return far ? { lat, lng } : CITY_CENTER;
}

// Mapa sorpresa: la ciudad de fondo, centrada en el centro, con 9 pines "?" repartidos donde no tapan
// los botones de arriba ni el texto de abajo. No dice qué locales participan.
function MysteryMap({ places, padBottom, pinSize }: { places: Place[]; padBottom: number; pinSize: number }) {
  const c = cityCenter(places);
  const city = Platform.OS === 'web' || inCity(c.lat, c.lng);
  const { cover, onMapReady, onMapLoaded } = useMapReveal(MAP_BG);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0 }}>
      {city ? (
        <City3D camera={{ center: { latitude: c.lat, longitude: c.lng }, zoom: 15.6 }} />
      ) : (
        <MapView
          provider={PROVIDER_GOOGLE}
          style={{ flex: 1 }}
          customMapStyle={DARK_MAP_STYLE}
          initialRegion={{ latitude: c.lat, longitude: c.lng, latitudeDelta: 0.022, longitudeDelta: 0.022 }}
          onMapReady={onMapReady}
          onMapLoaded={onMapLoaded}
          scrollEnabled={false}
          zoomEnabled={false}
          pitchEnabled={false}
          rotateEnabled={false}
          toolbarEnabled={false}
          liteMode={Platform.OS === 'android'}
        />
      )}
      {city ? null : cover}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: padBottom }}>
        {SPOTS.map(([x, y], i) => (
          <View key={i} style={{ position: 'absolute', left: `${4 + x * 82}%`, top: `${14 + y * 110}%` }}>
            <MysteryPin size={pinSize} />
          </View>
        ))}
      </View>
    </View>
  );
}

export function RutaMiniMap({ places, padBottom = 0, pinSize = 34, route = false, mystery = false }: { places: Place[]; padBottom?: number; pinSize?: number; route?: boolean; mystery?: boolean }) {
  if (mystery) return <MysteryMap places={places} padBottom={padBottom} pinSize={pinSize} />;
  return <PlacesMap places={places} padBottom={padBottom} pinSize={pinSize} route={route} />;
}

// Mapa con los logos de los locales (por ejemplo, la ruta de un mes ya completada).
function PlacesMap({ places, padBottom, pinSize, route }: { places: Place[]; padBottom: number; pinSize: number; route: boolean }) {
  const ref = useRef<MapView>(null);
  const [tracks, setTracks] = useState(true);
  const real = places.filter((p) => p.lat != null && p.lng != null);
  const pts = real;
  const { cover, onMapReady, onMapLoaded } = useMapReveal(MAP_BG);
  useEffect(() => {
    const t = setTimeout(() => setTracks(false), 2500);
    return () => clearTimeout(t);
  }, []);

  // Los locales sobre la ciudad en 3D, con el pin parado en la puerta de cada uno.
  if (pts.length && pts.every((p) => inCity(p.lat!, p.lng!))) {
    return (
      <View pointerEvents="none" style={{ position: 'absolute', inset: 0 }}>
        <City3D
          fit={{ points: pts.map((p) => ({ latitude: p.lat!, longitude: p.lng! })), pad: { top: 48 + pinSize + 26, right: 46, bottom: 10 + padBottom, left: 46 }, maxZoom: 16.6 }}
          overlay={(project) => {
            const at = pts.map((p) => project(p.lat!, p.lng!));
            const side = sideBySide(at.map((q, i) => ({ id: String(i), ...q })));
            return pts.map((p, i) => (
              <Standing key={i} at={{ x: at[i].x + (side.get(String(i)) ?? 0), y: at[i].y }} width={pinSize + 16} height={pinSize + 26} foot={9}>
                <RutaPin name={p.name} logoUrl={p.logo_url} size={pinSize} route={route} />
              </Standing>
            ));
          }}
        />
      </View>
    );
  }

  if (Platform.OS === 'web' || pts.length === 0) {
    const list = places.slice(0, SPOTS.length);
    return (
      <View pointerEvents="none" style={{ position: 'absolute', inset: 0, backgroundColor: MAP_BG }}>
        {list.map((l, i) => (
          <View key={i} style={{ position: 'absolute', left: `${SPOTS[i][0] * 100}%`, top: `${SPOTS[i][1] * 100}%` }}>
            <RutaPin name={l.name} logoUrl={l.logo_url} size={pinSize} route={route} />
          </View>
        ))}
      </View>
    );
  }

  const lat = pts.reduce((a, p) => a + p.lat!, 0) / pts.length;
  const lng = pts.reduce((a, p) => a + p.lng!, 0) / pts.length;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0 }}>
      <MapView
        ref={ref}
        provider={PROVIDER_GOOGLE}
        style={{ flex: 1 }}
        customMapStyle={DARK_MAP_STYLE}
        initialRegion={{ latitude: lat, longitude: lng, latitudeDelta: 0.02, longitudeDelta: 0.02 }}
        onMapReady={() => {
          ref.current?.fitToCoordinates(pts.map((p) => ({ latitude: p.lat!, longitude: p.lng! })), {
            edgePadding: { top: 70, right: 50, bottom: 50 + padBottom, left: 50 },
            animated: false,
          });
          onMapReady();
        }}
        onMapLoaded={onMapLoaded}
        scrollEnabled={false}
        zoomEnabled={false}
        pitchEnabled={false}
        rotateEnabled={false}
        toolbarEnabled={false}
        liteMode={Platform.OS === 'android'}
      >
        {pts.map((p, i) => (
          <Marker key={i} coordinate={{ latitude: p.lat!, longitude: p.lng! }} tracksViewChanges={tracks} anchor={{ x: 0.5, y: 1 }}>
            <RutaPin name={p.name} logoUrl={p.logo_url} size={pinSize} route={route} />
          </Marker>
        ))}
      </MapView>
      {cover}
    </View>
  );
}
