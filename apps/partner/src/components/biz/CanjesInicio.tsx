'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { Barras } from '@/components/biz/Barras';
import { supabase, type Business } from '@/lib/supabase';

// Inicio: canjes confirmados por día en las últimas 2 semanas. Datos reales del local (la base solo deja leer los propios).
// Las estadísticas son de Paso Firme y Paso Adelante: en Primer Paso se muestra bloqueado, igual que en Estadísticas.
const DIAS = 14;

export function CanjesInicio({ business }: { business: Business }) {
  const bloqueado = business.plan === 'primer_paso';
  const [dias, setDias] = useState<{ label: string; n: number; hoy: boolean }[] | null>(null);

  useEffect(() => {
    if (bloqueado) return;
    const ahora = Date.now();
    const desde = new Date(ahora - (DIAS - 1) * 864e5);
    desde.setHours(0, 0, 0, 0);
    supabase
      .from('redemptions')
      .select('created_at, confirmed_at')
      .eq('business_id', business.id)
      .eq('status', 'confirmed')
      .gte('created_at', desde.toISOString())
      .then(({ data }) => {
        const porDia = new Map<string, number>();
        for (const r of (data as { created_at: string; confirmed_at: string | null }[]) ?? []) {
          const d = new Date(r.confirmed_at ?? r.created_at);
          const k = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
          porDia.set(k, (porDia.get(k) ?? 0) + 1);
        }
        setDias(
          Array.from({ length: DIAS }, (_, i) => {
            const d = new Date(ahora - (DIAS - 1 - i) * 864e5);
            return { label: `${d.getDate()}/${d.getMonth() + 1}`, n: porDia.get(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`) ?? 0, hoy: i === DIAS - 1 };
          }),
        );
      });
  }, [business.id, bloqueado]);

  if (bloqueado) {
    return (
      <section className="biz-card flex items-start gap-4">
        <span className="biz-fila-i">
          <Lock size={19} aria-hidden />
        </span>
        <div>
          <h2 className="biz-h">Tus canjes día a día</h2>
          <p className="biz-p mt-1">El gráfico de canjes y las estadísticas vienen con Paso Firme y Paso Adelante.</p>
          <Link href="/plan" className="biz-enlace inline-block mt-2.5">Ver planes</Link>
        </div>
      </section>
    );
  }

  const total = dias?.reduce((a, d) => a + d.n, 0) ?? 0;
  return (
    <section className="biz-card">
      <div className="flex items-baseline justify-between gap-3 mb-5">
        <h2 className="biz-h">Canjes de las últimas 2 semanas</h2>
        <Link href="/estadisticas" className="biz-enlace whitespace-nowrap">Ver más</Link>
      </div>
      {dias === null ? (
        <div className="h-[190px] rounded-xl bg-bg animate-pulse" />
      ) : total === 0 ? (
        <p className="biz-p py-6">Todavía no hay canjes confirmados en estas 2 semanas. Cuando alguien canjee en tu local, lo ves aquí.</p>
      ) : (
        <Barras items={dias.map((d) => ({ label: d.hoy ? 'Hoy' : d.label, value: d.n }))} alto={150} titulo={`${total} canjes confirmados en las últimas 2 semanas`} />
      )}
    </section>
  );
}
