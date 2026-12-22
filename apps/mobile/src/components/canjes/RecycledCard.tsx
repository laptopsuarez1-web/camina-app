import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';

// Lista de locales liviana: las tarjetas que quedaron lejos de lo que se ve se sacan y dejan un hueco del mismo alto
// (la lista no se mueve). Vuelven a dibujarse bastante antes de entrar en pantalla, así nunca se ve un hueco.
const MARGIN = 1200;
export type CardWindow = { offset: number; height: number; listTop: number; told: number; listeners: Set<() => void> };

export function useCardWindow() {
  return useMemo(() => {
    const w: CardWindow = { offset: 0, height: 900, listTop: 0, told: 0, listeners: new Set() };
    return {
      window: w,
      onScroll(offset: number, height: number) {
        w.offset = offset;
        w.height = height;
        // Cada ~150 px alcanza: el margen es mucho más grande.
        if (Math.abs(offset - w.told) < 150) return;
        w.told = offset;
        w.listeners.forEach((f) => f());
      },
      onListTop(y: number) { w.listTop = y; },
    };
  }, []);
}

export function RecycledCard({ window: w, render }: { window: CardWindow; render: () => ReactNode }) {
  const box = useRef({ y: 0, height: 0 });
  // Alto del hueco cuando la tarjeta está lejos; null = dibujada.
  const [gap, setGap] = useState<number | null>(null);
  useEffect(() => {
    const check = () => {
      const { y, height } = box.current;
      if (!height) return;
      const top = w.listTop + y;
      const far = top + height < w.offset - MARGIN || top > w.offset + w.height + MARGIN;
      setGap(far ? height : null);
    };
    w.listeners.add(check);
    return () => { w.listeners.delete(check); };
  }, [w]);
  return (
    <View onLayout={(e) => { box.current = { y: e.nativeEvent.layout.y, height: e.nativeEvent.layout.height }; }} style={gap != null ? { height: gap } : undefined}>
      {gap == null ? render() : null}
    </View>
  );
}
