import { useCallback, useRef, type RefObject } from 'react';
import { useWindowDimensions } from 'react-native';
import type MapView from 'react-native-maps';
import { backToBolivia, boliviaMinZoom, MAX_ZOOM, type VisibleRegion } from '@/lib/bolivia-map';

const BACK_MS = 350;

// Para los mapas que se pueden mover: tope de zoom hacia afuera y, si se arrastra fuera del país, vuelve solo.
// (`setMapBoundaries` de react-native-maps no sirve: en iPhone el mapa de Google lo ignora con la arquitectura nueva.)
export function useBoliviaOnly(ref: RefObject<MapView | null>) {
  const { width } = useWindowDimensions();
  const quietUntil = useRef(0);
  const keepInside = useCallback((r: VisibleRegion) => {
    // El aviso que llega al terminar la propia vuelta no debe disparar otra.
    if (Date.now() < quietUntil.current) return;
    const center = backToBolivia(r);
    if (!center) return;
    quietUntil.current = Date.now() + BACK_MS + 400;
    ref.current?.animateCamera({ center }, { duration: BACK_MS });
  }, [ref]);
  // En iPhone hay que mandar siempre los dos topes juntos: el que falta queda en 0.
  return { keepInside, minZoomLevel: boliviaMinZoom(width), maxZoomLevel: MAX_ZOOM };
}
