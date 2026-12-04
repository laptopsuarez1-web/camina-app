import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Aire extra abajo para hojas dentro de un Modal en Android: ahí la pantalla llega hasta el borde y, con la navegación de
// 3 botones (atrás, inicio, recientes), esa barra del sistema tapaba los botones de abajo. En iPhone ya sobra con el padding fijo.
export function useNavBarPad(): number {
  const insets = useSafeAreaInsets();
  return Platform.OS === 'android' ? insets.bottom : 0;
}
