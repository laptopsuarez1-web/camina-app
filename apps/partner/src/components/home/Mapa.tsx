'use client';

import type { GeoJSONSource, Map as MapLibre, Marker, PaddingOptions } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';
import { estilo } from './mapa-estilo';

// Mapa 3D de Tarija (MapLibre). Se carga recién cuando está por entrar en pantalla.
// - Al bajar por la página la cámara gira despacio, hasta que la persona toca el mapa: desde ahí manda ella.
// - En la página, el dedo sigue bajando la web y el mapa se mueve con dos dedos; en pantalla completa se usa libre.
export type Punto = { id: string; nombre: string; logo?: string; lugar: [number, number]; clase?: string };
export type Vista = { center: [number, number]; zoom: number; pitch: number; bearing: number };

const TEXTOS = {
  'CooperativeGesturesHandler.WindowsHelpText': 'Usa Ctrl y la rueda para acercar el mapa',
  'CooperativeGesturesHandler.MacHelpText': 'Usa ⌘ y la rueda para acercar el mapa',
  'CooperativeGesturesHandler.MobileHelpText': 'Usa dos dedos para mover el mapa',
};
const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Mapa({
  puntos,
  vista,
  vistaMovil,
  elegido,
  onElegir,
  propio,
  recorrido,
  margen,
  etiqueta,
  grande = true,
}: {
  puntos: Punto[];
  vista: Vista;
  vistaMovil?: Vista;
  elegido?: string | null;
  onElegir?: (id: string) => void;
  propio?: { nombre: string; lugar: [number, number] };
  recorrido?: [number, number][];
  margen?: Partial<PaddingOptions>;
  etiqueta: string;
  grande?: boolean;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapLibre | null>(null);
  const pines = useRef<Map<string, HTMLElement>>(new Map());
  const pinPropio = useRef<{ m: Marker; txt: HTMLElement } | null>(null);
  const tocado = useRef(false);
  const inicial = useRef({ puntos, vista, vistaMovil, propio, recorrido, margen });
  const elegir = useRef(onElegir);
  const [listo, setListo] = useState(false);
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    elegir.current = onElegir;
  }, [onElegir]);

  useEffect(() => {
    const el = lienzo.current;
    const marco = caja.current;
    if (!el || !marco) return;
    let vivo = true;
    let limpiar = () => {};
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        import('maplibre-gl').then(({ default: ml }) => {
          if (!vivo) return;
          const { puntos: ps, vista: v, vistaMovil: vm, propio: yo, recorrido: ruta, margen: mg } = inicial.current;
          const fin = window.innerWidth < 900 && vm ? vm : v;
          const calma = quieto();
          let m: MapLibre;
          try {
            m = new ml.Map({
              container: el,
              style: estilo(location.origin),
              ...fin,
              ...(calma ? {} : { zoom: fin.zoom - 1.1, pitch: 12, bearing: fin.bearing - 34 }),
              minZoom: 11.5,
              maxZoom: 19,
              maxPitch: 70,
              maxBounds: [-64.785, -21.575, -64.67, -21.5],
              attributionControl: { compact: true },
              cooperativeGestures: true,
              locale: TEXTOS,
              canvasContextAttributes: { antialias: true },
              pixelRatio: Math.min(2, window.devicePixelRatio),
            });
          } catch {
            return; // sin WebGL queda la imagen fija del mapa
          }
          mapa.current = m;
          if (mg && window.innerWidth >= 900) m.setPadding({ top: 0, left: 0, right: 0, bottom: 0, ...mg });
          const escala = () => marco.style.setProperty('--z', String(Math.min(1, Math.max(0.62, 0.62 + (m.getZoom() - 13.6) * 0.2))));
          m.on('zoom', escala);
          escala();

          ps.forEach((p, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = `w-pin ${p.clase ?? ''}`;
            b.setAttribute('aria-label', p.nombre);
            const c = document.createElement('span');
            c.style.setProperty('--i', String(i));
            if (p.logo) {
              const img = document.createElement('img');
              img.src = `/_next/image?url=${encodeURIComponent(p.logo)}&w=128&q=75`;
              img.alt = '';
              // Las fotos verticales llenan el pin; los logos anchos se ven enteros.
              img.addEventListener('load', () => img.classList.toggle('is-alta', img.naturalHeight > img.naturalWidth * 1.2));
              c.append(img);
            } else c.textContent = p.nombre.charAt(0);
            b.append(c);
            b.addEventListener('click', (ev) => {
              ev.stopPropagation();
              elegir.current?.(p.id);
            });
            pines.current.set(p.id, b);
            new ml.Marker({ element: b, anchor: 'bottom' }).setLngLat(p.lugar).addTo(m);
          });
          if (yo) {
            const d = document.createElement('div');
            d.className = 'w-pin-yo';
            const t = document.createElement('b');
            t.textContent = yo.nombre;
            const s = document.createElement('span');
            d.append(t, s);
            const mk = new ml.Marker({ element: d, anchor: 'bottom', draggable: true }).setLngLat(yo.lugar).addTo(m);
            mk.on('dragstart', () => (tocado.current = true));
            pinPropio.current = { m: mk, txt: t };
          }

          m.on('load', () => {
            if (!vivo) return;
            setListo(true);
            const dibujar = (k: number) => {
              if (!ruta) return;
              const s = m.getSource('ruta') as GeoJSONSource | undefined;
              s?.setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: cortar(ruta, k) } });
            };
            if (ruta) {
              m.addSource('ruta', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: cortar(ruta, calma ? 1 : 0.002) } } });
              const linea = { source: 'ruta', layout: { 'line-cap': 'round' as const, 'line-join': 'round' as const } };
              m.addLayer({ id: 'ruta-luz', type: 'line', ...linea, paint: { 'line-color': '#62f0b6', 'line-width': 26, 'line-blur': 22, 'line-opacity': 0.55 } });
              m.addLayer({ id: 'ruta-linea', type: 'line', ...linea, paint: { 'line-color': '#62f0b6', 'line-width': 7 } });
            }
            let raf = 0;
            let entro = false;
            const seguir = () => {
              raf = 0;
              if (!vivo || tocado.current || !entro) return;
              const r = marco.getBoundingClientRect();
              const k = 1 - (r.top + r.height / 2) / window.innerHeight; // 0,5 = centrado
              m.jumpTo({ bearing: fin.bearing + (k - 0.5) * 34, zoom: fin.zoom + Math.max(0, k - 0.5) * 0.9 });
            };
            const alBajar = () => {
              if (!raf && entro) raf = requestAnimationFrame(seguir);
            };
            const suelta = () => (tocado.current = true);
            m.on('dragstart', suelta);
            m.on('zoomstart', (ev) => ev.originalEvent && suelta());
            m.on('rotatestart', (ev) => ev.originalEvent && suelta());
            const ver = new IntersectionObserver(
              ([x]) => {
                if (!x.isIntersecting) return;
                ver.disconnect();
                marco.dataset.viva = '1';
                if (calma) return;
                m.easeTo({ ...fin, duration: 2600, easing: (t) => 1 - Math.pow(1 - t, 3) });
                m.once('moveend', () => (entro = true));
                if (ruta) {
                  const t0 = performance.now() + 900;
                  const paso = (t: number) => {
                    if (!vivo) return;
                    const k = Math.min(1, Math.max(0.002, (t - t0) / 4200));
                    dibujar(k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
                    if (k < 1) requestAnimationFrame(paso);
                  };
                  requestAnimationFrame(paso);
                }
              },
              { threshold: 0.25 },
            );
            ver.observe(marco);
            if (!calma) window.addEventListener('scroll', alBajar, { passive: true });
            limpiar = () => {
              ver.disconnect();
              window.removeEventListener('scroll', alBajar);
              if (raf) cancelAnimationFrame(raf);
            };
          });
        });
      },
      { rootMargin: '500px 0px' },
    );
    io.observe(marco);
    const guardados = pines.current;
    return () => {
      vivo = false;
      io.disconnect();
      limpiar();
      guardados.clear();
      mapa.current?.remove();
      mapa.current = null;
    };
  }, []);

  // El nombre que escribe la persona aparece en su pin.
  useEffect(() => {
    if (propio && pinPropio.current) pinPropio.current.txt.textContent = propio.nombre;
  }, [propio, listo]);

  // Local elegido: la cámara vuela hasta su puerta.
  useEffect(() => {
    pines.current.forEach((b, id) => b.classList.toggle('is-on', id === elegido));
    const p = puntos.find((x) => x.id === elegido);
    const m = mapa.current;
    if (!p || !m) return;
    tocado.current = true;
    m.flyTo({ center: p.lugar, zoom: Math.max(17, m.getZoom()), pitch: 62, bearing: m.getBearing() + 25, duration: quieto() ? 0 : 2000, essential: true });
  }, [elegido, puntos]);

  // Pantalla completa dentro de la página: gestos libres y Escape para salir.
  useEffect(() => {
    const m = mapa.current;
    if (!m) return;
    if (abierto) m.cooperativeGestures.disable();
    else m.cooperativeGestures.enable();
    document.documentElement.style.overflow = abierto ? 'hidden' : '';
    m.resize();
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false);
    window.addEventListener('keydown', tecla);
    return () => {
      window.removeEventListener('keydown', tecla);
      document.documentElement.style.overflow = '';
    };
  }, [abierto]);

  const mover = (d: number) => {
    tocado.current = true;
    mapa.current?.easeTo({ zoom: mapa.current.getZoom() + d, duration: 450 });
  };
  const volver = () => {
    tocado.current = false;
    const v = window.innerWidth < 900 && vistaMovil ? vistaMovil : vista;
    mapa.current?.flyTo({ ...v, duration: quieto() ? 0 : 1600 });
  };

  return (
    <div className={`w-mapa${listo ? ' is-lista' : ''}${abierto ? ' is-grande' : ''}`} ref={caja} role="region" aria-label={etiqueta}>
      <div className="w-mapa-lienzo" ref={lienzo} />
      {listo ? (
        <div className="w-mapa-ctl">
          <button type="button" onClick={() => mover(1)} aria-label="Acercar">
            <Icono d="M12 5v14M5 12h14" />
          </button>
          <button type="button" onClick={() => mover(-1)} aria-label="Alejar">
            <Icono d="M5 12h14" />
          </button>
          <button type="button" onClick={volver} aria-label="Ver toda la ciudad">
            <Icono d="M4 11l8-7 8 7M6 9.5V20h12V9.5" />
          </button>
          {grande ? (
            <button type="button" onClick={() => setAbierto((x) => !x)} aria-label={abierto ? 'Salir de pantalla completa' : 'Ver en pantalla completa'}>
              <Icono d={abierto ? 'M6 6l12 12M18 6L6 18' : 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5'} />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Icono({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Primer tramo del recorrido, según el avance k (de 0 a 1).
function cortar(r: [number, number][], k: number): [number, number][] {
  const largos = r.slice(1).map((p, i) => Math.hypot(p[0] - r[i][0], p[1] - r[i][1]));
  let resta = largos.reduce((a, b) => a + b, 0) * k;
  const sal: [number, number][] = [r[0]];
  for (let i = 0; i < largos.length; i++) {
    if (resta >= largos[i]) {
      sal.push(r[i + 1]);
      resta -= largos[i];
    } else {
      const t = largos[i] ? resta / largos[i] : 0;
      sal.push([r[i][0] + (r[i + 1][0] - r[i][0]) * t, r[i][1] + (r[i + 1][1] - r[i][1]) * t]);
      break;
    }
  }
  return sal;
}
