// Navegadores internos (Instagram, Facebook, Messenger, TikTok...): son visores limitados.
// Ahí el link de la App Store (https) no abre y el scroll con animaciones se entrecorta.
export function esNavegadorInterno(ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent) {
  return /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Messenger|musical_ly|BytedanceWebview|TikTok|Snapchat|Line\//i.test(ua);
}

export function sistema(ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent): 'ios' | 'android' | 'other' {
  return /iphone|ipad|ipod/i.test(ua) ? 'ios' : /android/i.test(ua) ? 'android' : 'other';
}

// Dirección que sí abre la tienda desde un navegador interno.
// Android: el visor de Instagram/Facebook no abre market:// (da error), pero sí le pasa los intent:// al teléfono,
// que abre la app de Play Store. Si no hay Play Store, el teléfono usa el link https de respaldo.
// iPhone: itms-apps:// abre la App Store.
export function linkTiendaInterno(os: 'ios' | 'android', https: string): string {
  if (os === 'ios') return https.replace(/^https?:\/\//, 'itms-apps://');
  const id = /[?&]id=([\w.]+)/.exec(https)?.[1] ?? 'bo.camina.app';
  return `intent://details?id=${id}#Intent;scheme=market;package=com.android.vending;S.browser_fallback_url=${encodeURIComponent(https)};end`;
}

// Dirección que saca la página del visor interno y la abre en el navegador del teléfono.
// Android: intent:// hacia Chrome. iPhone (iOS 17 o más nuevo): x-safari-https:// abre Safari.
export function linkNavegadorExterno(os: 'ios' | 'android', https: string): string {
  if (os === 'ios') return https.replace(/^https:\/\//, 'x-safari-https://');
  const sinEsquema = https.replace(/^https?:\/\//, '');
  return `intent://${sinEsquema}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(https)};end`;
}
