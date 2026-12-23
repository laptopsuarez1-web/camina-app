import { type StyleProp, type ImageStyle } from 'react-native';
import { LocalImage } from '@/components/ui/LocalImage';

const ICON = require('@/../assets/icon.png');
const ICON_NAVIDAD = require('@/../assets/navidad/icon.png');

// Navidad: del 1 de diciembre de 2026 al 6 de enero de 2027 (Reyes) el ícono dentro de la app lleva la corona navideña.
// Pasada esa fecha vuelve solo al normal (sin servidor ni cambios).
export function isNavidad(now = new Date()) {
  const t = now.getTime();
  return t >= new Date(2026, 11, 1).getTime() && t < new Date(2027, 0, 7).getTime();
}

// Ícono de Camina cuadrado con las puntas redondeadas (como en la tienda). `round` lo deja circular.
export function AppIcon({ size, round, style, label }: { size: number; round?: boolean; style?: StyleProp<ImageStyle>; label?: string }) {
  return (
    <LocalImage
      source={isNavidad() ? ICON_NAVIDAD : ICON}
      accessible={!!label}
      accessibilityLabel={label}
      style={[{ width: size, height: size, borderRadius: round ? size / 2 : size * 0.22 }, style]}
    />
  );
}
