'use client';

import { useSyncExternalStore } from 'react';

// Pasos por día que la persona elige en la portada. Lo comparten el recorrido Tarija–La Paz y los premios
// ("te alcanza en 3 días"), para que toda la página responda al mismo número.
let pasos = 8000;
const oyentes = new Set<() => void>();
export function setPasos(n: number) {
  pasos = n;
  oyentes.forEach((f) => f());
}
const sub = (f: () => void) => {
  oyentes.add(f);
  return () => void oyentes.delete(f);
};
export const usePasos = () => useSyncExternalStore(sub, () => pasos, () => 8000);

export const METROS_POR_PASO = 0.75;
// Regla real de la app: 1 Punto cada 1.000 pasos, hasta 20 por día.
export const puntosPorDia = (p: number) => Math.min(20, Math.floor(p / 1000));
export const miles = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
