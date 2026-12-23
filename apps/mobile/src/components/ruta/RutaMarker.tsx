import { useEffect, useState, type ComponentProps } from 'react';
import { Marker } from 'react-native-maps';
import { RutaPin } from '@/components/ruta/RutaPin';

// Pin de la Ruta sobre el mapa de Google. El mapa "fotografía" el pin: se deja actualizar al salir y otra vez cuando se
// pinta cada imagen (logo, huellas), y después se congela. Con un tope fijo, un logo que tardaba quedaba en blanco para siempre.
export function RutaMarker({ pin, ...marker }: Omit<ComponentProps<typeof Marker>, 'children' | 'tracksViewChanges'> & { pin: ComponentProps<typeof RutaPin> }) {
  const [painted, setPainted] = useState(0);
  const [frozenAt, setFrozenAt] = useState(-1);
  useEffect(() => {
    const t = setTimeout(() => setFrozenAt(painted), painted ? 700 : 2500);
    return () => clearTimeout(t);
  }, [painted]);
  return (
    <Marker {...marker} tracksViewChanges={frozenAt !== painted}>
      <RutaPin {...pin} onPainted={() => setPainted((n) => n + 1)} />
    </Marker>
  );
}
