import { Image, type ImageProps } from 'expo-image';

// Imágenes propias de la app (moneda, huellas, corona, Baifo). Van con expo-image y prioridad alta: las de React Native,
// cuando la app se actualizó por OTA, esperan en la misma fila que las fotos de internet y con mala señal no aparecían.
// Adentro de un pin del mapa va `Image` de React Native: Google "fotografía" el pin y expo-image puede no salir en la foto.
export function LocalImage(props: ImageProps) {
  return <Image accessible={false} priority="high" cachePolicy="memory-disk" {...props} />;
}
