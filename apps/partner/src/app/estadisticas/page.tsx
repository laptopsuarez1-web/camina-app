'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useBusinessAuth } from '@/hooks/useBusinessAuth';
import { DashboardShell, TopBar } from '@/components/DashboardShell';
import { Barras } from '@/components/biz/Barras';
import { PlanCerrado } from '@/components/biz/piezas';

interface Row {
  id: string;
  status: 'pending' | 'confirmed' | 'expired' | 'cancelled';
  created_at: string;
  confirmed_at: string | null;
  extra_consumption: boolean | null;
  benefit: { name: string } | null;
}

const PERIODOS = [7, 30, 90] as const;
type Periodo = (typeof PERIODOS)[number];

export default function EstadisticasPage() {
  const { business } = useBusinessAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const locked = business?.plan === 'primer_paso';

  useEffect(() => {
    if (!business || locked) {
      setLoading(false);
      return;
    }
    const since = new Date(Date.now() - 90 * 24 * 3600 * 1000).toISOString();
    supabase
      .from('redemptions')
      .select('id, status, created_at, confirmed_at, extra_consumption, benefit:benefits(name)')
      .eq('business_id', business.id)
      .eq('status', 'confirmed')
      .gte('created_at', since)
      .then(({ data }) => {
        setRows((data as unknown as Row[]) ?? []);
        setLoading(false);
      });
  }, [business, locked]);

  // Hoy, fijado una vez al abrir la página: los gráficos cuentan los últimos días hacia atrás desde aquí.
  const [ahora] = useState(() => Date.now());
  const [periodo, setPeriodo] = useState<Periodo>(30);
  const stats = useMemo(() => {
    const desde = ahora - periodo * 24 * 3600 * 1000;
    const enPeriodo = rows.filter((r) => new Date(r.confirmed_at ?? r.created_at).getTime() >= desde);
    const total = enPeriodo.length;
    const answered = enPeriodo.filter((r) => r.extra_consumption !== null);
    const bought = answered.filter((r) => r.extra_consumption).length;
    const byDay = new Map<string, number>();
    const byHour = new Array(24).fill(0) as number[];
    const byBenefit = new Map<string, number>();
    for (const r of enPeriodo) {
      const d = new Date(r.confirmed_at ?? r.created_at);
      const key = d.toISOString().slice(0, 10);
      byDay.set(key, (byDay.get(key) ?? 0) + 1);
      byHour[d.getHours()] += 1;
      const name = r.benefit?.name ?? 'Premio';
      byBenefit.set(name, (byBenefit.get(name) ?? 0) + 1);
    }
    // 7 y 30 días: una barra por día. 90 días: una barra por semana.
    const dia = (k: number) => new Date(ahora - k * 24 * 3600 * 1000);
    const days =
      periodo === 90
        ? Array.from({ length: 13 }, (_, w) => {
            let value = 0;
            for (let k = 0; k < 7; k++) value += byDay.get(dia((12 - w) * 7 + k).toISOString().slice(0, 10)) ?? 0;
            const ini = dia((12 - w) * 7 + 6);
            return { label: `${ini.getDate()}/${ini.getMonth() + 1}`, value };
          })
        : Array.from({ length: periodo }, (_, i) => {
            const d = dia(periodo - 1 - i);
            return { label: `${d.getDate()}/${d.getMonth() + 1}`, value: byDay.get(d.toISOString().slice(0, 10)) ?? 0 };
          });
    const ranking = [...byBenefit.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    // Horario comercial (8 a 22 h); si hubo canjes fuera de ese horario, se muestran las 24 horas.
    const fuera = byHour.some((v, h) => v > 0 && (h < 8 || h > 22));
    const hours = byHour.map((value, h) => ({ label: `${h}h`, value })).filter((_, h) => fuera || (h >= 8 && h <= 22));
    const top = [...byBenefit.entries()].sort((a, b) => b[1] - a[1])[0];
    return {
      total,
      pct: answered.length > 0 ? Math.round((bought / answered.length) * 100) : null,
      answered: answered.length,
      days,
      hours,
      top,
      ranking,
    };
  }, [rows, ahora, periodo]);

  return (
    <DashboardShell>
      <TopBar title="Estadísticas" subtitle="Cómo te va con Camina. Solo cuentan los canjes confirmados." />

      {locked ? (
        <PlanCerrado titulo="Las estadísticas vienen con Paso Firme">
          Ves cuántos canjes tuviste por día, a qué hora te visitan más, cuál es tu premio favorito y cuántos clientes compraron algo más.
        </PlanCerrado>
      ) : loading ? (
        <p className="biz-p">Cargando…</p>
      ) : (
        <div className="biz-pila">
          <div className="biz-seg justify-self-start" role="group" aria-label="Período">
            {PERIODOS.map((p) => (
              <button key={p} type="button" aria-pressed={periodo === p} className={periodo === p ? 'is-on' : ''} onClick={() => setPeriodo(p)}>
                {p} días
              </button>
            ))}
          </div>
          <dl className="biz-cifras">
            <div>
              <dt>Canjes confirmados</dt>
              <dd>{stats.total}</dd>
            </div>
            <div>
              <dt>Compraron algo más</dt>
              <dd>
                {stats.pct === null ? '—' : `${stats.pct}%`}
                <small>{stats.answered} {stats.answered === 1 ? 'respuesta' : 'respuestas'}</small>
              </dd>
            </div>
            <div>
              <dt>Premio más canjeado</dt>
              <dd className="es-texto">
                {stats.top ? stats.top[0] : '—'}
                {stats.top && <small>{stats.top[1]} {stats.top[1] === 1 ? 'canje' : 'canjes'}</small>}
              </dd>
            </div>
          </dl>

          <section className="biz-card">
            <h2 className="biz-h mb-5">{periodo === 90 ? 'Canjes por semana' : 'Canjes por día'}</h2>
            {stats.total === 0 ? <Vacio /> : <Barras items={stats.days} alto={200} titulo={`${stats.total} canjes en los últimos ${periodo} días`} />}
          </section>

          <div className="biz-dos es-par">
            <section className="biz-card">
              <h2 className="biz-h mb-5">Horas con más visitas</h2>
              {stats.total === 0 ? <Vacio /> : <Barras items={stats.hours} titulo="Canjes por hora del día" />}
            </section>
            <section className="biz-card">
              <h2 className="biz-h mb-5">Premios más canjeados</h2>
              {stats.ranking.length === 0 ? (
                <Vacio />
              ) : (
                <ul className="flex flex-col gap-5">
                  {stats.ranking.map(([nombre, n]) => (
                    <li key={nombre}>
                      <div className="flex justify-between gap-3 text-[16px] mb-2">
                        <span className="font-semibold truncate">{nombre}</span>
                        <span className="text-muted whitespace-nowrap">{n} {n === 1 ? 'canje' : 'canjes'}</span>
                      </div>
                      <div className="h-3 rounded-full bg-bg overflow-hidden">
                        <div className="h-full rounded-full biz-bar es-x" style={{ width: `${(n / stats.ranking[0][1]) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

// Sin canjes confirmados en el período: se dice claro, sin gráficos vacíos.
function Vacio() {
  return <p className="biz-p py-4">Todavía no hay canjes confirmados en este período.</p>;
}
