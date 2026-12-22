'use client';

import Image from 'next/image';
import { useMemo, useRef, useState } from 'react';
import Mapa, { type Punto, type Vista } from './Mapa';
import { Coin } from './ui';
import type { Local } from './data';

// Todos los locales sobre el mapa 3D de Tarija. Al tocar un pin o un logo, la cámara vuela hasta el local y muestra sus premios.
const VISTA: Vista = { center: [-64.7302, -21.5372], zoom: 14.75, pitch: 56, bearing: -18 };
const MOVIL: Vista = { center: [-64.7305, -21.5362], zoom: 13.7, pitch: 48, bearing: -14 };

export default function MapaLocales({ locales }: { locales: Local[] }) {
  const [sel, setSel] = useState<string | null>(null);
  const fila = useRef<HTMLUListElement>(null);
  const conLugar = useMemo(() => locales.filter((l) => l.lugar), [locales]);
  const puntos = useMemo<Punto[]>(() => conLugar.map((l) => ({ id: l.id, nombre: l.nombre, logo: l.logo, lugar: l.lugar as [number, number] })), [conLugar]);
  const local = conLugar.find((l) => l.id === sel);

  const elegir = (id: string) => {
    setSel(id);
    const b = fila.current?.querySelector<HTMLElement>(`[data-id="${id}"]`);
    if (b && fila.current) fila.current.scrollTo({ left: b.offsetLeft - fila.current.clientWidth / 2 + b.clientWidth / 2, behavior: 'smooth' });
  };

  return (
    <div className="w-ciudad">
      <Mapa puntos={puntos} vista={VISTA} vistaMovil={MOVIL} elegido={sel} onElegir={elegir} etiqueta="Mapa de Tarija con los locales de Camina" />
      {local ? (
        <div className="w-ficha" key={local.id} aria-live="polite">
          <button type="button" className="w-ficha-x" onClick={() => setSel(null)} aria-label="Cerrar">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
          <h3>{local.nombre}</h3>
          <p>{[local.categoria, local.direccion].filter(Boolean).join(', ')}</p>
          {local.premios.length ? (
            <ul>
              {local.premios.slice(0, 3).map((p) => (
                <li key={`${p.nombre}-${p.puntos}`}>
                  <span>
                    <b>{p.nombre}</b>
                    <small>{p.detalle}</small>
                  </span>
                  <em>
                    <Coin size={20} />
                    {p.puntos}
                  </em>
                </li>
              ))}
            </ul>
          ) : (
            <p>Hoy no tiene premios publicados. Sigue en el mapa de la app.</p>
          )}
        </div>
      ) : null}
      <ul className="w-fila" ref={fila} aria-label="Locales de Camina">
        {conLugar.map((l) => (
          <li key={l.id} data-id={l.id}>
            <button type="button" onClick={() => elegir(l.id)} aria-pressed={sel === l.id}>
              <span>{l.logo ? <Image src={l.logo} alt="" width={64} height={64} /> : l.nombre.charAt(0)}</span>
              {l.nombre}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
