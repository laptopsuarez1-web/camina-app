import { useImperativeHandle, useMemo, useRef, type ComponentType, type Ref, type RefAttributes } from 'react';
import type { DomWebViewProps, DomWebViewRef } from '@expo/dom-webview';
import { requireOptionalNativeModule } from 'expo';

// Página web dentro de la app. Usa el visor que Expo ya trae compilado (paquete `expo`), por eso llega por OTA sin una
// versión nueva en las tiendas. No se agrega a package.json a propósito: cambiaría la versión nativa y cortaría la OTA.
export type WebFrameRef = { run: (order: object) => void };

export const webFrameAvailable = () => !!requireOptionalNativeModule('ExpoDomWebViewModule');

type NativeFrame = ComponentType<DomWebViewProps & RefAttributes<DomWebViewRef>>;

export function WebFrame({ uri, onOrder, onGone, ref }: { uri: string; onOrder: (data: string) => void; onGone: () => void; ref: Ref<WebFrameRef> }) {
  // Se pide recién acá: en una versión de la app sin el visor, importarlo arriba daría error al abrir.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Frame = useMemo(() => (require('@expo/dom-webview') as { WebView: NativeFrame }).WebView, []);
  const view = useRef<DomWebViewRef>(null);
  useImperativeHandle(ref, () => ({
    run: (order) => view.current?.injectJavaScript(`window.mapa && window.mapa(${JSON.stringify(order)});true;`),
  }), []);
  return (
    <Frame
      ref={view}
      source={{ uri }}
      style={{ flex: 1, backgroundColor: '#1f1250' }}
      onMessage={(e) => onOrder(e.nativeEvent.data)}
      onContentProcessDidTerminate={onGone}
      onRenderProcessGone={onGone}
      // El dedo mueve el mapa, no la página.
      scrollEnabled={false}
      bounces={false}
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      automaticallyAdjustContentInsets={false}
      contentInsetAdjustmentBehavior="never"
    />
  );
}
