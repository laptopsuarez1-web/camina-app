'use client';

import { useNombre } from './nombre';

// Muestra el nombre que escribió la persona, o el texto de siempre si no escribió nada.
export default function ConNombre({ si, no }: { si: string; no: string }) {
  const n = useNombre().trim();
  return <>{n ? si.replace('{n}', n) : no}</>;
}
