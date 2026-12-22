'use client';

import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { HUELLAS_D, HUELLAS_M, KM_TOTAL, PUEBLOS, TARIJA, type Huella } from './relieve';
import { METROS_POR_PASO, miles, puntosPorDia, setPasos, usePasos } from './ritmo';
import { Coin } from './ui';

// Portada: el relieve real entre Tarija y La Paz. La persona elige cuántos pasos da al día y las huellas avanzan por la
// carretera hasta donde llegaría en un mes. Alturas, ruta, kilómetros y luces de las ciudades son datos reales.
const MIN = 2000;
const MAX = 20000;

function tiempo(dias: number) {
  if (dias < 60) return `${Math.round(dias)} días`;
  const m = Math.round(dias / 30);
  return `${m} meses`;
}

function donde(km: number) {
  const i = PUEBLOS.findIndex((p) => p.km > km);
  if (i <= 0) return `Vas camino a ${PUEBLOS[0].nombre}.`;
  return `Pasas ${PUEBLOS[i - 1].nombre}, camino a ${PUEBLOS[i].nombre}.`;
}

function Camino({ huellas, km, v }: { huellas: readonly Huella[]; km: number; v: 'd' | 'm' }) {
  const n = Math.max(1, Math.round((km / KM_TOTAL) * huellas.length));
  const cabeza = huellas[Math.min(n, huellas.length) - 1];
  return (
    <div className={`w-camino w-camino-${v}`} aria-hidden="true">
      {huellas.map((h, i) => {
        const lado = i % 2 ? 1 : -1;
        return (
          <i
            key={i}
            className={`hm-foot hm-foot-${i % 2 ? 'R' : 'L'}${i < n ? ' is-on' : ''}`}
            style={{ left: `${h[0]}%`, top: `${h[1]}%`, transform: `matrix(${h[2]},${h[3]},${-h[4]},${-h[5]},0,0) translateX(${lado * 52}%)`, ['--i' as string]: i }}
          />
        );
      })}
      <span className="w-pueblo is-on is-origen" style={{ left: `${TARIJA[v][0]}%`, top: `${TARIJA[v][1]}%` }}>
        Tarija
      </span>
      {PUEBLOS.filter((p) => p.nombre !== 'Challapata').map((p) => (
        <span key={p.nombre} className={`w-pueblo${km >= p.km ? ' is-on' : ''}`} style={{ left: `${p[v][0]}%`, top: `${p[v][1]}%` }}>
          {p.nombre}
        </span>
      ))}
      <span className="w-mes" style={{ left: `${cabeza[0]}%`, top: `${cabeza[1]}%` }}>
        {miles(km)} km
      </span>
    </div>
  );
}

export default function Portada({ children }: { children: ReactNode }) {
  const pasos = usePasos();
  const meta = (pasos * METROS_POR_PASO * 30) / 1000;
  const [km, setKm] = useState(meta);

  // Las huellas caminan hasta el nuevo punto en vez de saltar. Al cargar, salen desde Tarija.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const r = requestAnimationFrame(() => setKm(meta));
      return () => cancelAnimationFrame(r);
    }
    let raf = 0;
    let desde: number | null = null;
    const t0 = performance.now();
    const tick = (t: number) => {
      setKm((actual) => {
        if (desde === null) desde = primera ? 0 : actual;
        const k = Math.min(1, (t - t0) / (primera ? 1800 : 450));
        if (k >= 1) primera = false;
        return desde + (meta - desde) * (1 - Math.pow(1 - k, 3));
      });
      if (t - t0 < (primera ? 1800 : 450)) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [meta]);

  const kmDia = (pasos * METROS_POR_PASO) / 1000;
  const texto = useMemo(() => ({ donde: donde(meta), lapaz: tiempo(KM_TOTAL / kmDia) }), [meta, kmDia]);

  return (
    <section className="w-portada hm-dark" data-theme="dark" aria-labelledby="hm-h1">
      <div className="w-relieve">
        <picture>
          <source media="(max-width: 899px)" srcSet="/web/v3/relieve-movil.webp" width={1000} height={1400} />
          <img src="/web/v3/relieve.webp" alt="Relieve de los Andes entre Tarija y La Paz, de noche, con las ciudades encendidas" width={2400} height={1350} fetchPriority="high" />
        </picture>
        <Camino huellas={HUELLAS_D} km={km} v="d" />
        <Camino huellas={HUELLAS_M} km={km} v="m" />
      </div>
      <div className="hm-wrap w-portada-in">
        <div className="w-portada-txt">{children}</div>
        <div className="w-ritmo">
          <label htmlFor="w-pasos">Tus pasos al día</label>
          <output htmlFor="w-pasos">{miles(pasos)}</output>
          <input
            id="w-pasos"
            type="range"
            min={MIN}
            max={MAX}
            step={500}
            value={pasos}
            onChange={(e) => setPasos(Number(e.target.value))}
            aria-valuetext={`${miles(pasos)} pasos al día: ${miles(meta)} kilómetros en un mes`}
            style={{ '--v': `${((pasos - MIN) / (MAX - MIN)) * 100}%` } as CSSProperties}
          />
          <p className="w-ritmo-km">
            <b>{miles(meta)} km en un mes.</b> {texto.donde} Llegas a La{'\u00a0'}Paz en {texto.lapaz}.
          </p>
          <p className="w-ritmo-pts">
            <Coin size={24} />
            <span>
              Y sumas <b>{puntosPorDia(pasos)} Puntos</b> cada día.
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}

let primera = true;
