'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { esNavegadorInterno } from '@/lib/in-app';
import { Phone } from './ui';

// Portada: el aro de pasos de la app, enorme, detrás del teléfono real. Al abrir se dibuja y el teléfono sube desde abajo;
// al bajar por la página el aro se cierra y el teléfono se pone de frente y se acerca.
export default function Portada({ children }: { children: ReactNode }) {
  const caja = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = caja.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches || esNavegadorInterno()) return;
    let raf = 0;
    const pintar = () => {
      raf = 0;
      const k = Math.min(1, Math.max(0, window.scrollY / (el.offsetHeight * 0.7)));
      el.style.setProperty('--baja', k.toFixed(3));
    };
    const pedir = () => {
      if (!raf) raf = requestAnimationFrame(pintar);
    };
    // Con mouse, el teléfono acompaña al puntero.
    const mirar = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      el.style.setProperty('--px', (e.clientX / window.innerWidth - 0.5).toFixed(3));
      el.style.setProperty('--py', (e.clientY / window.innerHeight - 0.5).toFixed(3));
    };
    pintar();
    window.addEventListener('scroll', pedir, { passive: true });
    el.addEventListener('pointermove', mirar, { passive: true });
    return () => {
      window.removeEventListener('scroll', pedir);
      el.removeEventListener('pointermove', mirar);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className="w-portada hm-dark" data-theme="dark" aria-labelledby="hm-h1" ref={caja}>
      <div className="hm-wrap w-portada-in">
        <div className="w-portada-txt">{children}</div>
        <div className="w-portada-tel">
          <svg className="w-aro" viewBox="0 0 400 400" aria-hidden="true">
            <circle className="w-aro-base" cx="200" cy="200" r="172" />
            <circle className="w-aro-lleno" cx="200" cy="200" r="172" pathLength="100" />
          </svg>
          <div className="w-gira">
            <Phone src="/web/v3/inicio.webp" alt="Inicio de Camina: 6.840 pasos hoy, 10 días de racha y los locales cerca" className="w-tel" sizes="(max-width: 899px) 72vw, 400px" preload />
          </div>
        </div>
      </div>
    </section>
  );
}
