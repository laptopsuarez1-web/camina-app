import { type StyleProp, type ImageStyle } from 'react-native';
import { LocalImage } from '@/components/ui/LocalImage';

const ICON = require('@/../assets/icon.png');

// Ícono de Camina cuadrado con las puntas redondeadas (como en la tienda). `round` lo deja circular.
export function AppIcon({ size, round, style, label }: { size: number; round?: boolean; style?: StyleProp<ImageStyle>; label?: string }) {
  return (
    <LocalImage
      source={ICON}
      accessible={!!label}
      accessibilityLabel={label}
      style={[{ width: size, height: size, borderRadius: round ? size / 2 : size * 0.22 }, style]}
    />
  );
}
