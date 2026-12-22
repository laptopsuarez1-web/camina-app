import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';

// Vista web (solo para revisar pantallas): la misma página en un iframe, y solo si se prende a mano.
export type WebFrameRef = { run: (order: object) => void };
export const webFrameAvailable = () => (globalThis as { caminaMapaVivo?: boolean }).caminaMapaVivo === true;

export function WebFrame({ uri, onOrder, ref }: { uri: string; onOrder: (data: string) => void; onGone: () => void; ref: Ref<WebFrameRef> }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useImperativeHandle(ref, () => ({ run: (order) => frame.current?.contentWindow?.postMessage(JSON.stringify(order), '*') }), []);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && typeof e.data === 'string') onOrder(e.data);
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, [onOrder]);
  return <iframe ref={frame} src={uri} title="Mapa" style={{ border: 0, width: '100%', height: '100%' }} />;
}
