import { Image } from 'expo-image';
import { Platform } from 'react-native';
import { createPrefetcher } from '@/lib/prefetch-queue';

// Guarda fotos en el teléfono antes de mostrarlas, sin volver a bajar las que ya están.
// En Android la librería ya revisa lo guardado sola, así que solo en iPhone hace falta mirar antes.
export const prefetchImages = createPrefetcher(
  async (url) => Platform.OS === 'ios' && !!(await Image.getCachePathAsync(url)),
  (urls) => Image.prefetch(urls, 'memory-disk'),
);
