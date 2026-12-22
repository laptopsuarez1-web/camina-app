import type { ReactNode } from 'react';
import { mona } from '@/lib/fuente';
import './home.css';
import './web.css';
import HomeMotion from './HomeMotion';

// Base común de las páginas públicas nuevas (portada y /comercios): tipografía, arranque del movimiento y salto al contenido.

// Marca .hm-js en <html> antes de pintar (solo si se permite movimiento), para que lo que se revela no parpadee.
// Si el director de movimiento no arranca en 4 s, se quita y todo queda visible.
const BOOT =
  "(function(){var r=document.documentElement;if(!matchMedia('(prefers-reduced-motion: reduce)').matches){r.classList.add('hm-js');setTimeout(function(){if(!r.dataset.hmReady)r.classList.remove('hm-js')},4000)}})()";

export default function Shell({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`hm ${mona.variable} ${className}`}>
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      <a className="hm-skip" href="#contenido">
        Saltar al contenido
      </a>
      {children}
      <HomeMotion />
    </div>
  );
}
