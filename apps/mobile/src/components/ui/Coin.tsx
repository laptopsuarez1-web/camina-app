import { Image } from 'react-native';
import { LocalImage } from '@/components/ui/LocalImage';

// La moneda de Puntos de Camina. Siempre es la imagen de la marca (no se redibuja); `gold` es la dorada de los comercios destacados.
// `onPainted` es para los pines del mapa (ver LocalImage): ahí va la imagen de React Native y avisa cuando se pintó.
// Decorativa: el valor al lado ya dice "Puntos", así que no se anuncia sola.
export function Coin({ size = 16, gold = false, onPainted }: { size?: number; gold?: boolean; onPainted?: () => void }) {
  const source = gold ? require('@/../assets/camina-coin-gold.png') : require('@/../assets/camina-coin.png');
  const style = { width: size, height: size, borderRadius: size / 2 };
  if (onPainted) return <Image accessible={false} source={source} fadeDuration={0} onLoad={onPainted} style={style} />;
  return <LocalImage source={source} style={style} />;
}
