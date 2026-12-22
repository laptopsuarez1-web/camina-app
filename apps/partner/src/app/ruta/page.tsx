'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useBusinessAuth } from '@/hooks/useBusinessAuth';
import { DashboardShell, TopBar } from '@/components/DashboardShell';
import { RutaVisitas } from '@/components/RutaVisitas';
import { mensajeError } from '@/lib/errors';

type Resumen = {
  month: string;
  in_route: number;
  visits: number;
  is_featured: boolean;
  prize_title: string | null;
  prize_detail: string | null;
};

function mesLargo(iso: string) {
  const m = new Date(iso + 'T12:00:00').toLocaleDateString('es-BO', { month: 'long', year: 'numeric' });
  return m.charAt(0).toUpperCase() + m.slice(1);
}

// Todo lo de la Ruta del mes para este local, en un solo lugar y en orden: código, visitas, números, premio y cómo funciona.
export default function RutaPage() {
  const { business } = useBusinessAuth();
  const [codigo, setCodigo] = useState<string | null>(null);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!business) return;
    supabase.rpc('my_route_code', { p_business: business.id }).then(({ data, error: e }) => {
      if (e) setError(mensajeError(e));
      else setCodigo((data as string) ?? null);
    });
    supabase.rpc('route_business_overview', { p_business: business.id }).then(({ data }) => {
      if (data) setResumen(data as Resumen);
    });
  }, [business]);

  async function cambiarCodigo() {
    if (!business) return;
    if (!window.confirm('¿Cambiar el código de la Ruta? El anterior deja de servir y tienes que avisarle el nuevo a tu equipo.')) return;
    const { data, error: e } = await supabase.rpc('reset_route_code', { p_business: business.id });
    if (e) setError(mensajeError(e));
    else setCodigo(data as string);
  }

  return (
    <DashboardShell>
      <TopBar
        title="Ruta del mes"
        subtitle={resumen ? `${mesLargo(resumen.month)}. Todo lo de la Ruta para tu local.` : 'Todo lo de la Ruta para tu local.'}
      />

      <div className="biz-dos">
        <div className="biz-pila">
          <section className="biz-boleto">
            <div>
              <h2 className="biz-boleto-t">Código de la Ruta</h2>
              <span className="biz-codigo es-lila">{codigo ?? '····'}</span>
              <p className="biz-boleto-d !max-w-[54ch]">
                Dáselo a quien viene por la Ruta cuando paga. La persona lo escribe en la app, estando en tu local. No es el mismo que el código de Canjes.
              </p>
              <button type="button" onClick={cambiarCodigo} disabled={!codigo} className="biz-boleto-a">Cambiar código</button>
              {error && <p className="mt-2.5 text-[15px] text-[#f8c08d]">{error}</p>}
            </div>
            {resumen && (
              <div className="flex items-center gap-5">
                <span className="text-[52px] font-extrabold leading-none tracking-[-0.03em]">{resumen.in_route}</span>
                <p className="text-[17px] font-semibold leading-snug max-w-[24ch]">
                  {resumen.in_route === 1 ? 'persona tiene' : 'personas tienen'} tu local en su Ruta este mes
                </p>
              </div>
            )}
          </section>
          {business && <RutaVisitas businessId={business.id} />}
        </div>

        <div className="biz-pila">
          {resumen?.is_featured && (
            <section className="rounded-3xl p-6 bg-[#f6cf6b] text-[#3d2a00]">
              <h2 className="biz-h">Tu local es el protagonista de este mes</h2>
              <p className="text-[15px] mt-1.5">Se ve con marco dorado en el mapa de la Ruta para todas las personas.</p>
            </section>
          )}
          {resumen?.prize_title && (
            <section className="biz-card">
              <h2 className="text-[15px] text-muted font-medium">Premio del mes</h2>
              <p className="biz-h mt-1">{resumen.prize_title}</p>
              {resumen.prize_detail && <p className="biz-p mt-1.5 whitespace-pre-line">{resumen.prize_detail}</p>}
            </section>
          )}
          <section className="biz-card">
            <h2 className="biz-h mb-3">Cómo funciona</h2>
            <ol className="text-[15.5px] leading-[1.5] list-decimal pl-5 grid gap-2.5 marker:font-bold">
              <li>Cada mes las personas arman su Ruta con locales y la recorren.</li>
              <li>Cuando llegan a tu local, tú les das el código de la Ruta al pagar.</li>
              <li>La persona lo escribe en la app estando en tu local y su visita queda confirmada al instante.</li>
              <li>Dale el código solo a quien compró. Es una venta normal: no das descuento ni Puntos.</li>
            </ol>
          </section>
        </div>
      </div>
    </DashboardShell>
  );
}
