'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { esNavegadorInterno } from '@/lib/in-app';

// Pantallas de color a página completa. Al bajar, el color siguiente sale desde abajo en un círculo y va llenando la pantalla,
// como el resumen del mes de la app. Con "reducir movimiento" o dentro de Instagram se ven una debajo de otra.
export type Escena = { id: string; color: 'violeta' | 'lila' | 'menta' | 'noche' | 'uva'; contenido: ReactNode };

export default function Escenas({ escenas, id, etiqueta }: { escenas: Escena[]; id?: string; etiqueta: string }) {
  const caja = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = caja.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches || esNavegadorInterno()) return;
    const capas = Array.from(el.querySelectorAll<HTMLElement>('.w-esc'));
    const n = capas.length;
    let raf = 0;
    const pintar = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const tramo = (r.height - vh) / Math.max(1, n - 1 + 0.35);
      const pos = -r.top / tramo; // 0 = primera, 1 = segunda llena…
      const radio = Math.hypot(window.innerWidth / 2, vh) * 1.03;
      let activa = 0;
      capas.forEach((c, i) => {
        // El color ocupa el último 60 % de cada tramo; antes la pantalla queda quieta para leer.
        const k = i === 0 ? 1 : Math.min(1, Math.max(0, (pos - (i - 1) - 0.4) / 0.6));
        const e = k * k * (3 - 2 * k);
        c.style.clipPath = k >= 1 ? 'none' : `circle(${(radio * e).toFixed(1)}px at 50% 100%)`;
        c.style.visibility = k <= 0 ? 'hidden' : 'visible';
        c.style.setProperty('--k', e.toFixed(3));
        if (k > 0.55) activa = i;
      });
      const dentro = r.top < vh * 0.6;
      capas.forEach((c, i) => {
        c.classList.toggle('is-on', dentro && i === activa);
        c.toggleAttribute('inert', i !== activa);
      });
      el.dataset.theme = capas[activa].dataset.tono;
      el.style.setProperty('--activa', String(activa));
    };
    const pedir = () => {
      if (!raf) raf = requestAnimationFrame(pintar);
    };
    pintar();
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    return () => {
      window.removeEventListener('scroll', pedir);
      window.removeEventListener('resize', pedir);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const tono = (c: Escena['color']) => (c === 'lila' ? 'lila' : c === 'menta' ? 'mint' : 'dark');
  return (
    <section className="w-escenas" id={id} ref={caja} aria-label={etiqueta} data-theme={tono(escenas[0].color)} style={{ ['--n' as string]: escenas.length }}>
      <div className="w-escenas-fijo">
        {escenas.map((s) => (
          <div key={s.id} className={`w-esc is-${s.color}`} data-tono={tono(s.color)}>
            {s.contenido}
          </div>
        ))}
      </div>
    </section>
  );
}

// Contenido habitual: titular enorme, una frase y la pantalla real de la app.
export function Pantallazo({ t, d, children }: { t: string; d: string; children: ReactNode }) {
  return (
    <div className="hm-wrap w-panta">
      <div className="w-panta-txt">
        <h3>{t}</h3>
        <p>{d}</p>
      </div>
      <div className="w-panta-tel">{children}</div>
    </div>
  );
}
