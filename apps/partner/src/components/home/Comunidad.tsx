'use client';

import Image from 'next/image';
import { useRef, useState, type KeyboardEvent } from 'react';
import { COMUNIDAD } from './data';

// Razones para volver a salir mañana. Escritorio: lista a la izquierda y el teléfono cambia. Celular: pestañas arriba.
export default function Comunidad() {
  const [act, setAct] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (act + d + COMUNIDAD.length) % COMUNIDAD.length;
    setAct(n);
    tabs.current[n]?.focus();
  };

  return (
    <div className="w-com">
      <div className="w-com-lista" role="tablist" aria-label="Hábito y comunidad" onKeyDown={onKey}>
        {COMUNIDAD.map((g, i) => (
          <button
            key={g.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            role="tab"
            type="button"
            id={`tab-${g.id}`}
            aria-selected={act === i}
            aria-controls="w-com-panel"
            tabIndex={act === i ? 0 : -1}
            onClick={() => setAct(i)}
          >
            <b>{g.tab}</b>
            <span>{g.d}</span>
          </button>
        ))}
      </div>
      <div className="w-com-panel" id="w-com-panel" role="tabpanel" aria-labelledby={`tab-${COMUNIDAD[act].id}`}>
        <p className="w-com-txt">{COMUNIDAD[act].d}</p>
        <div className="hm-phone w-tel">
          <div className="hm-phone-screen">
            {COMUNIDAD.map((g, i) => (
              <Image key={g.id} src={g.img} alt={act === i ? g.alt : ''} aria-hidden={act !== i} className={act === i ? 'is-on' : ''} width={640} height={1451} sizes="(max-width: 900px) 70vw, 340px" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
