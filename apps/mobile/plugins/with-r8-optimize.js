// Google Play (recomendación "Mejora la memoria y el rendimiento con la optimización de R8"):
// el build ya minifica, pero Expo usa "proguard-android.txt", que trae "-dontoptimize" y apaga la
// optimización de R8. Acá se cambia por "proguard-android-optimize.txt" para que R8 optimice de verdad.
const { withAppBuildGradle } = require('expo/config-plugins');

module.exports = function withR8Optimize(config) {
  return withAppBuildGradle(config, (cfg) => {
    const src = cfg.modResults.contents;
    if (src.includes('proguard-android-optimize.txt')) return cfg;
    if (!src.includes('getDefaultProguardFile("proguard-android.txt")')) {
      throw new Error('with-r8-optimize: no se encontró getDefaultProguardFile("proguard-android.txt") en app/build.gradle');
    }
    cfg.modResults.contents = src.replace(
      'getDefaultProguardFile("proguard-android.txt")',
      'getDefaultProguardFile("proguard-android-optimize.txt")',
    );
    return cfg;
  });
};
