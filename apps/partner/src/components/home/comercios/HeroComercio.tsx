'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import Mapa, { type Punto, type Vista } from '../Mapa';
import { RUTAS, type Local } from '../data';
import { setNombre, useNombre } from './nombre';

const VISTA: Vista = { center: [-64.7292, -21.5358], zoom: 15.1, pitch: 60, bearing: -22 };
const MOVIL: Vista = { center: [-64.7294, -21.5358], zoom: 14.1, pitch: 52, bearing: -16 };
const LUGAR: [number, number] = [-64.7283, -21.5346];

// Héroe de /comercios: el mapa 3D con los locales reales. La persona escribe el nombre de su local y su pin aparece en Tarija.
export default function HeroComercio({ locales }: { locales: Local[] }) {
  const nombre = useNombre();
  const [sel, setSel] = useState<string | null>(null);
  const puntos = useMemo<Punto[]>(() => locales.filter((l) => l.lugar).map((l) => ({ id: l.id, nombre: l.nombre, logo: l.logo, lugar: l.lugar as [number, number] })), [locales]);
  const propio = useMemo(() => ({ nombre: nombre.trim() || 'Tu local', lugar: LUGAR }), [nombre]);

  return (
    <section className="hm-dark w-hc" data-theme="dark" aria-labelledby="cx-h1">
      <Mapa puntos={puntos} vista={VISTA} vistaMovil={MOVIL} propio={propio} elegido={sel} onElegir={setSel} margen={{ left: 620 }} etiqueta="Mapa de Tarija con los locales de Camina y el tuyo" />
      <div className="hm-wrap w-hc-in">
        <h1 id="cx-h1" className="w-h1">
          Pon tu local en el camino.
        </h1>
        <p className="hm-lead">La gente de Tarija sale a caminar y busca dónde parar. Escribe el nombre de tu local y míralo en el mapa.</p>
        <div className="w-hc-campo">
          <label htmlFor="w-nombre" className="hm-sr">
            Nombre de tu local
          </label>
          <input id="w-nombre" type="text" maxLength={26} autoComplete="organization" placeholder="Nombre de tu local" value={nombre} onChange={(e) => setNombre(e.target.value)} />
          <Link className="hm-btn" href={RUTAS.registro} data-medir="comercios_hero_sumar">
            Sumarlo gratis
          </Link>
        </div>
        <p className="w-hc-nota">Arrastra tu pin hasta tu esquina.</p>
      </div>
    </section>
  );
}
