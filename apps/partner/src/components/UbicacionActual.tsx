'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { LocateFixed } from 'lucide-react';

const MapPicker = dynamic(() => import('@/components/MapPicker').then((m) => m.MapPicker), { ssr: false });

export type Punto = { lat: number; lng: number };

// Calle y número a partir del punto, con OpenStreetMap. Si no responde, la persona escribe la dirección.
async function calleDelPunto({ lat, lng }: Punto): Promise<string | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=es&lat=${lat.toFixed(6)}&lon=${lng.toFixed(6)}`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (!res.ok) return null;
    const a = ((await res.json()) as { address?: Record<string, string> }).address ?? {};
    if (a.road) return [a.road, a.house_number].filter(Boolean).join(' ');
    return a.neighbourhood ?? a.suburb ?? null;
  } catch {
    return null;
  }
}

// «Usar mi ubicación actual»: pone el pin en el mapa y completa la dirección si todavía no la escribió.
export function UbicacionActual({
  punto,
  onPunto,
  direccion,
  onDireccion,
}: {
  punto: Punto | null;
  onPunto: (p: Punto) => void;
  direccion: string;
  onDireccion: (d: string) => void;
}) {
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const direccionRef = useRef(direccion);
  useEffect(() => {
    direccionRef.current = direccion;
  });
  const puesta = useRef<string | null>(null);

  function usar() {
    setAviso(null);
    if (!navigator.geolocation) {
      setAviso('Este navegador no permite obtener la ubicación. Escribe la dirección.');
      return;
    }
    setBuscando(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        onPunto(p);
        const calle = await calleDelPunto(p);
        setBuscando(false);
        // Lo que la persona escribió a mano no se pisa.
        const escrita = direccionRef.current.trim();
        if (calle && (!escrita || escrita === puesta.current)) {
          puesta.current = calle;
          onDireccion(calle);
        } else if (!escrita) setAviso('Ya tenemos el punto. Ahora escribe la calle y el número.');
      },
      () => {
        setBuscando(false);
        setAviso('No pudimos obtener tu ubicación. Permite el acceso en el navegador o escribe la dirección.');
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  return (
    <div className="grid gap-3">
      <button type="button" onClick={usar} disabled={buscando} className="biz-btn is-quieto w-full">
        <LocateFixed size={19} aria-hidden />
        {buscando ? 'Buscando tu ubicación…' : 'Usar mi ubicación actual'}
      </button>
      {aviso && (
        <p role="status" className="text-[14px] text-warn">
          {aviso}
        </p>
      )}
      {punto ? (
        <>
          <MapPicker value={punto} onChange={onPunto} />
          <p className="text-[14px] text-muted">Mueve el pin si tu local no está justo ahí.</p>
        </>
      ) : (
        !aviso && <p className="text-[14px] text-muted">Tócalo si estás en tu local ahora.</p>
      )}
    </div>
  );
}
