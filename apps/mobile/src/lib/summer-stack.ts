// Las vistas de Summer que están abiertas, de la primera a la que se ve.
// sel: fiesta elegida (0 es la boletería). near: el mapa abre acercado. way: el mapa dibuja solo cómo llegar.
export type SummerView = { ver: 'pagina' | 'mapa' | 'fiesta'; sel: number; near?: boolean; way?: boolean };

// Un doble toque no abre dos veces lo mismo.
export function pushView(views: SummerView[], v: SummerView): SummerView[] {
  const top = views[views.length - 1];
  return top && top.ver === v.ver ? views : [...views, v];
}

export const popView = (views: SummerView[]): SummerView[] => (views.length > 1 ? views.slice(0, -1) : views);

// Quedan armadas la que se ve, la de abajo y la página. Así, por más vueltas que se den, nunca hay más de un mapa completo a la vez.
export const mountedViews = (views: SummerView[]): number[] =>
  views.flatMap((v, i) => (i >= views.length - 2 || v.ver === 'pagina' ? [i] : []));
