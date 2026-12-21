// Play Console (v27): casi todas las fallas son OutOfMemoryError ("Sin memoria"), muchas en el proceso del mapa
// de Google y al decodificar imágenes. largeHeap pide a Android más memoria para la app (mapa + fotos de locales).
const { withAndroidManifest } = require('expo/config-plugins');

module.exports = function withLargeHeap(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    if (app) app.$['android:largeHeap'] = 'true';
    return cfg;
  });
};
