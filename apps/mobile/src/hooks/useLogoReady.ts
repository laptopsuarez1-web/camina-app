import { useEffect, useState } from 'react';
import { Image } from 'react-native';
import { createLogoQueue } from '@/lib/map-logos';

const queue = createLogoQueue((url) => Image.prefetch(url));

// Se llama apenas llegan los comercios (precarga de pestañas), para que al abrir el mapa los logos ya estén.
export function prefetchMapLogos(urls: (string | null | undefined)[]) {
  for (const u of urls) if (u) queue.want(u);
}

// 'wait': todavía baja. 'slow': tarda; el pin sale con el ícono de su categoría y el logo entra apenas llega.
// 'ok': ya está en la caché del teléfono. 'none': el local no tiene logo.
export type LogoState = 'wait' | 'slow' | 'ok' | 'none';
const SLOW_MS = 4000;

export function useLogoReady(logoUrl?: string | null): LogoState {
  const [done, setDone] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!logoUrl || queue.isReady(logoUrl)) return;
    let alive = true;
    const t = setTimeout(() => setSlow(true), SLOW_MS);
    queue.want(logoUrl, true).then(() => { if (alive) setDone(logoUrl); });
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [logoUrl]);
  if (!logoUrl) return 'none';
  if (done === logoUrl || queue.isReady(logoUrl)) return 'ok';
  return slow ? 'slow' : 'wait';
}
