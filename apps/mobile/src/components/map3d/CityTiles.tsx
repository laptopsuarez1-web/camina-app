import { Platform, View } from 'react-native';
import { UrlTile } from 'react-native-maps';
import { Text } from '@/components/ui/Text';
import { CITY_TILES, TILE_MAX_Z, TILE_MIN_Z } from './camera';

// La ciudad en 3D sobre el mapa de Google que se mueve con el dedo (Ruta del mes y mapa de Premios).
// Si los mosaicos no llegan (sin red, otra ciudad), queda el mapa de Google de siempre, con los mismos colores.
export function CityTiles() {
  if (Platform.OS === 'web') return null;
  return <UrlTile urlTemplate={CITY_TILES} minimumZ={TILE_MIN_Z} maximumZ={TILE_MAX_Z} tileSize={512} zIndex={-1} />;
}

// Crédito que pide OpenStreetMap por usar sus datos.
export function MapCredit({ bottom }: { bottom: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', right: 10, bottom }}>
      <Text allowFontScaling={false} style={{ fontSize: 9.5, color: 'rgba(230,222,252,0.6)' }}>© OpenStreetMap © OpenMapTiles</Text>
    </View>
  );
}
