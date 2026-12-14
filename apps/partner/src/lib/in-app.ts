// Navegadores internos (Instagram, Facebook, Messenger, TikTok...): son visores limitados.
// Ahí el link de la App Store (https) no abre y el scroll con animaciones se entrecorta.
export function esNavegadorInterno(ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent) {
  return /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Messenger|musical_ly|BytedanceWebview|TikTok|Snapchat|Line\//i.test(ua);
}

export function sistema(ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent): 'ios' | 'android' | 'other' {
  return /iphone|ipad|ipod/i.test(ua) ? 'ios' : /android/i.test(ua) ? 'android' : 'other';
}

// Dirección que sí abre la tienda desde un navegador interno.
export function linkTiendaInterno(os: 'ios' | 'android', https: string): string {
  if (os === 'ios') return https.replace(/^https?:\/\//, 'itms-apps://');
  const id = /[?&]id=([\w.]+)/.exec(https)?.[1] ?? 'bo.camina.app';
  return `market://details?id=${id}`;
}
