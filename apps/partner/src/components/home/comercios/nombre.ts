'use client';

import { useSyncExternalStore } from 'react';

// Nombre que la persona escribe en la portada de /comercios. Aparece en su pin del mapa, en el panel y en el cierre.
let nombre = '';
const oyentes = new Set<() => void>();
export function setNombre(n: string) {
  nombre = n.slice(0, 26);
  oyentes.forEach((f) => f());
}
const sub = (f: () => void) => {
  oyentes.add(f);
  return () => void oyentes.delete(f);
};
export const useNombre = () => useSyncExternalStore(sub, () => nombre, () => '');
