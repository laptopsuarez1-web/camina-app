'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Check, Minus, Store } from 'lucide-react';
import { type BusinessPlan } from '@/lib/supabase';
import { LANZAMIENTO, PLANS, PLAN_EXPLICA } from '@/lib/plans';

// Sección que viene con otro plan: qué hace y cómo tenerla.
export function PlanCerrado({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="biz-cerrado">
      <h2>{titulo}</h2>
      <p>{children}</p>
      <Link href="/plan" className="biz-btn">
        Ver planes
      </Link>
    </div>
  );
}

// Pasos de un formulario largo: se puede tocar cualquiera para ir directo.
export function PasoCabecera({ paso, titulos, ayuda, onIr }: { paso: number; titulos: string[]; ayuda: string[]; onIr: (n: number) => void }) {
  return (
    <>
      <div className="biz-pasos" role="group" aria-label="Pasos">
        {titulos.map((t, i) => (
          <button key={t} type="button" onClick={() => onIr(i + 1)} aria-label={`Paso ${i + 1} de ${titulos.length}: ${t}`} aria-current={i + 1 === paso ? 'step' : undefined} className={i + 1 <= paso ? 'is-hecho' : ''}>
            <span>{t}</span>
          </button>
        ))}
      </div>
      <div className="biz-paso-h">
        <h2>{titulos[paso - 1]}</h2>
        <p>{ayuda[paso - 1]}</p>
      </div>
    </>
  );
}

// Tarjetas de planes: las mismas en «Tu plan» y al elegir plan por primera vez.
export function Planes({ actual, ocultar, boton, onElegir, ocupado }: { actual?: BusinessPlan; ocultar?: BusinessPlan; boton: (nombre: string) => string; onElegir: (id: BusinessPlan) => void; ocupado?: boolean }) {
  return (
    <div className="biz-planes">
      {PLANS.filter((p) => p.id !== ocultar).map((p) => {
        const activo = p.id === actual;
        return (
          <section key={p.id} className={`biz-plan-c${p.featured ? ' es-firme' : ''}`}>
            <h2>{p.name}</h2>
            <p className="biz-plan-precio">{p.price}</p>
            <p className="biz-plan-s">{p.id === 'primer_paso' ? 'Sin costo fijo' : LANZAMIENTO}</p>
            <p className="biz-plan-s mt-3">{p.blurb}</p>
            <ul>
              {p.features.map((f) => {
                const Icono = f.startsWith('Sin ') ? Minus : Check;
                return (
                  <li key={f}>
                    <Icono size={18} strokeWidth={2.6} aria-hidden />
                    <span>
                      {f}
                      {PLAN_EXPLICA[f] && <small>{PLAN_EXPLICA[f]}</small>}
                    </span>
                  </li>
                );
              })}
            </ul>
            <button type="button" onClick={() => onElegir(p.id)} disabled={activo || ocupado} className="biz-btn w-full">
              {activo ? 'Tu plan actual' : boton(p.name)}
            </button>
          </section>
        );
      })}
    </div>
  );
}

// Marco del ingreso y del registro: a un lado la marca (o lo que se le pase), al otro la tarea.
export function Puerta({ lado, pin, extra, children }: { lado?: React.ReactNode; pin?: React.ReactNode; extra?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="biz biz-puerta">
      <div className="biz-puerta-m">
        <div className="biz-puerta-solo !absolute inset-0 !z-0">
          <div className="biz-mapa" aria-hidden />
          <div className="biz-pin" aria-hidden>
            <span>{pin ?? <Store size={36} />}</span>
          </div>
        </div>
        <Link href="/comercios" className="biz-puerta-marca">
          <Image src="/camina-logo.png" alt="" width={38} height={38} />
          Camina
        </Link>
        {extra && <div className="relative z-[2]">{extra}</div>}
        <div className="biz-puerta-solo mt-auto">
          {lado ?? (
            <p className="text-[clamp(30px,3.2vw,50px)] font-[760] leading-[1.05] tracking-[-0.035em] max-w-[12em]" style={{ fontStretch: '112%' }}>
              La gente camina y llega a tu local.
            </p>
          )}
          <p className="mt-5 text-[13px] text-[#b9aedb]">Mapa: © colaboradores de OpenStreetMap</p>
        </div>
      </div>
      <main>
        <div className="biz-puerta-c">{children}</div>
      </main>
    </div>
  );
}
