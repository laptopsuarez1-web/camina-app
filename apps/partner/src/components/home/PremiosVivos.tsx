'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import type { Local, Premio } from './data';
import { miles, puntosPorDia, usePasos } from './ritmo';
import { Coin } from './ui';

// Premios activos de la app, con su foto. El tiempo ("te alcanza en 3 días") sale de los pasos elegidos en la portada.
const RUBROS: [string, RegExp][] = [
  ['Comer y beber', /caf|gastro|salte|restau|juice|bubble|pizza|burger|brunch|reposter|postre|pastel/i],
  ['Belleza y salud', /belleza|est[eé]tica|fisio/i],
  ['Deporte y juego', /gimnasio|deporte|marcial|f[uú]tbol|billar/i],
];
const FILTROS = ['Todos', 'Gratis', ...RUBROS.map(([n]) => n)];
const INICIAL = 8;

type Item = Premio & { local: Local };

// Uno de cada local por vuelta y primero los que tienen foto propia, así no se repite el mismo local seguido.
// De cada 4 premios, 3 son para comer o beber y 1 es de otro rubro.
function mezclar(locales: Local[]): Item[] {
  const listas = locales.map((local) =>
    local.premios.map((p) => ({ ...p, local })).sort((a, b) => Number(Boolean(b.img)) - Number(Boolean(a.img)) || Number(Boolean(b.gratis)) - Number(Boolean(a.gratis))),
  );
  const max = Math.max(0, ...listas.map((l) => l.length));
  const salida: Item[] = [];
  for (let i = 0; i < max; i++) for (const l of listas) if (l[i]) salida.push(l[i]);
  salida.sort((a, b) => Number(Boolean(b.img)) - Number(Boolean(a.img)));
  const comer = salida.filter((p) => RUBROS[0][1].test(p.local.categoria));
  const otros = salida.filter((p) => !RUBROS[0][1].test(p.local.categoria));
  return salida.map((_, i) => ((i % 4 === 3 && otros.length) || !comer.length ? otros.shift() : comer.shift()) as Item);
}

export default function PremiosVivos({ locales }: { locales: Local[] }) {
  const [filtro, setFiltro] = useState('Todos');
  const [todos, setTodos] = useState(false);
  const pasos = usePasos();
  const pts = Math.max(1, puntosPorDia(pasos));
  const items = useMemo(() => mezclar(locales), [locales]);
  const lista = items.filter((p) => {
    if (filtro === 'Todos') return true;
    if (filtro === 'Gratis') return p.gratis;
    return RUBROS.find(([n]) => n === filtro)?.[1].test(p.local.categoria);
  });
  const vista = todos ? lista : lista.slice(0, INICIAL);

  return (
    <div className="w-prem">
      <div className="w-filtros" role="group" aria-label="Filtrar premios">
        {FILTROS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filtro === f}
            onClick={() => {
              setFiltro(f);
              setTodos(false);
            }}
          >
            {f}
          </button>
        ))}
      </div>
      <ul className="w-prem-lista">
        {vista.map((p) => {
          const foto = p.img ?? p.local.portada;
          const dias = Math.ceil(p.puntos / pts);
          return (
            <li key={`${p.local.id}-${p.nombre}-${p.puntos}`}>
              <div className="w-prem-foto">
                {foto ? <Image src={foto} alt="" fill sizes="(max-width: 700px) 46vw, 300px" /> : null}
                {!foto && p.local.logo ? <Image className="is-logo" src={p.local.logo} alt="" width={96} height={96} /> : null}
                <span className="w-prem-pts">
                  <Coin size={22} />
                  {p.puntos}
                  <span className="hm-sr"> Puntos</span>
                </span>
              </div>
              <b>{p.nombre}</b>
              <span className="w-prem-det">{p.detalle}</span>
              <span className="w-prem-loc">
                {p.local.nombre}
                <em>{dias === 1 ? 'Te alcanza en 1 día' : `Te alcanza en ${dias} días`}</em>
              </span>
            </li>
          );
        })}
      </ul>
      <div className="w-prem-pie">
        {lista.length > INICIAL ? (
          <button type="button" className="hm-btn hm-btn-ghost" onClick={() => setTodos((t) => !t)} aria-expanded={todos}>
            {todos ? 'Ver menos' : `Ver los ${lista.length} premios`}
          </button>
        ) : null}
        <p>Tiempo calculado con {miles(pasos)} pasos al día. Cada local define sus premios y sus cupos: los vigentes están siempre en la app.</p>
      </div>
    </div>
  );
}
