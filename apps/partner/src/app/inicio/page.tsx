'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Ticket, ChevronRight } from 'lucide-react';
import { supabase, type Redemption, type BusinessNotification } from '@/lib/supabase';
import { useBusinessAuth } from '@/hooks/useBusinessAuth';
import { DashboardShell, TopBar } from '@/components/DashboardShell';
import { ClientesFieles } from '@/components/ClientesFieles';
import { ResumenMes, type Resumen } from '@/components/ResumenMes';
import { CanjesInicio } from '@/components/biz/CanjesInicio';

export default function InicioPage() {
  const { business } = useBusinessAuth();
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [todayQuotaLeft, setTodayQuotaLeft] = useState<number | null>(null);
  const [todayQuotaTotal, setTodayQuotaTotal] = useState<number | null>(null);
  const [news, setNews] = useState<BusinessNotification[]>([]);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [localCode, setLocalCode] = useState<string | null>(null);
  const [rutaCode, setRutaCode] = useState<string | null>(null);

  useEffect(() => {
    if (!business) return;

    supabase.from('business_local_codes').select('code').eq('business_id', business.id).maybeSingle().then(({ data }) => setLocalCode(data?.code ?? null));
    supabase.rpc('my_route_code', { p_business: business.id }).then(({ data, error }) => setRutaCode(error ? null : ((data as string) ?? null)));
    supabase.rpc('business_month_summary', { p_business: business.id }).then(({ data, error }) => setResumen(error ? null : ((data as Resumen) ?? null)));

    supabase
      .from('business_notifications')
      .select('id, title, body, read, created_at')
      .eq('business_id', business.id)
      .order('created_at', { ascending: false })
      .limit(3)
      .then(({ data }) => setNews((data as BusinessNotification[]) ?? []));

    supabase
      .from('redemptions')
      .select('id, code, status, created_at, confirmed_at, confirmed_via, benefit:benefits(name)')
      .eq('business_id', business.id)
      .order('created_at', { ascending: false })
      .limit(5)
      .then(({ data }) => setRedemptions((data as unknown as Redemption[]) ?? []));


    supabase
      .from('benefits')
      .select('id, daily_quota')
      .eq('business_id', business.id)
      .eq('active', true)
      .then(async ({ data: benefits }) => {
        // Los premios con cupones ilimitados no entran en esta cuenta — no
        // tiene sentido mostrar "quedan X de ilimitados". Si TODOS son
        // ilimitados, la tarjeta se oculta (ver abajo).
        const limited = (benefits ?? []).filter((b) => b.daily_quota != null) as { id: string; daily_quota: number }[];
        if (limited.length === 0) return;

        const dayStart = new Date();
        dayStart.setHours(0, 0, 0, 0);
        const { data: todayRedemptions } = await supabase
          .from('redemptions')
          .select('benefit_id')
          .in('benefit_id', limited.map((b) => b.id))
          .in('status', ['pending', 'confirmed'])
          .gte('created_at', dayStart.toISOString());

        const usedByBenefit = new Map<string, number>();
        for (const r of todayRedemptions ?? []) {
          usedByBenefit.set(r.benefit_id, (usedByBenefit.get(r.benefit_id) ?? 0) + 1);
        }
        const total = limited.reduce((a, b) => a + b.daily_quota, 0);
        const used = limited.reduce((a, b) => a + Math.min(b.daily_quota, usedByBenefit.get(b.id) ?? 0), 0);
        setTodayQuotaTotal(total);
        setTodayQuotaLeft(Math.max(0, total - used));
      });
  }, [business]);

  const mes = resumen?.month
    ? new Date(resumen.month + 'T12:00:00Z').toLocaleDateString('es-BO', { month: 'long', timeZone: 'UTC' })
    : '';
  const sinNoticias = news.filter((n) => !n.read).length;

  return (
    <DashboardShell>
      <TopBar title={`Hola, ${business?.name ?? ''}`} />

      <div className="biz-pila">
        <div className="biz-dos es-alto">
          {/* Lo que te trajo Camina: lo primero que ve el dueño, en un número. Solo lo que registramos (sin inventar plata). */}
          <section className="biz-llena order-2 min-[1100px]:order-1" aria-busy={!resumen}>
            <h2>Lo que te trajo Camina {mes ? `en ${mes}` : 'este mes'}</h2>
            {resumen && resumen.personas > 0 ? (
              <>
                <div>
                  <span className="biz-llena-n">{resumen.personas}</span>
                  <p className="biz-llena-p mt-5">{resumen.personas === 1 ? 'persona llegó' : 'personas llegaron'} a tu local por Camina</p>
                </div>
                <div className="biz-llena-d">
                  {resumen.nuevos > 0 && <span>{resumen.nuevos} {resumen.nuevos === 1 ? 'nueva' : 'nuevas'}</span>}
                  {resumen.volvieron > 0 && <span>{resumen.volvieron} {resumen.volvieron === 1 ? 'volvió' : 'volvieron'}</span>}
                  {resumen.compraron_extra > 0 && <span>{resumen.compraron_extra} {resumen.compraron_extra === 1 ? 'compró' : 'compraron'} algo más</span>}
                </div>
              </>
            ) : (
              <p className="biz-llena-p !max-w-[26ch] !text-[clamp(22px,2.4vw,32px)] !font-bold !leading-[1.15] tracking-[-0.02em]">
                {resumen ? 'Cuando lleguen tus primeros clientes caminando, aquí ves cuántos son y cuántos vuelven.' : ' '}
              </p>
            )}
          </section>

          {/* Los dos códigos que el local le da al cliente, siempre a la vista. */}
          <section className="biz-boleto order-1 min-[1100px]:order-2 h-full" aria-label="Tus códigos">
            <div>
              <h2 className="biz-boleto-t">Código del local</h2>
              <span className="biz-codigo">{localCode ?? '····'}</span>
              <p className="biz-boleto-d">Díselo al cliente cuando canjea su premio. Lo escribe en la app, estando en tu local.</p>
              <Link href="/canjes" className="biz-boleto-a">Ver canjes o cambiar el código</Link>
            </div>
            <div>
              <h2 className="biz-boleto-t">Código de la Ruta</h2>
              <span className="biz-codigo es-lila es-medio">{rutaCode ?? '····'}</span>
              <p className="biz-boleto-d">Díselo a quien viene por la Ruta del mes cuando paga.</p>
              <Link href="/ruta" className="biz-boleto-a">Ver la Ruta o cambiar el código</Link>
            </div>
          </section>
        </div>

        <dl className="biz-cifras">
          <div>
            <dt>{mes ? `Canjes en ${mes}` : 'Canjes este mes'}</dt>
            <dd>{resumen ? resumen.canjes : '—'}</dd>
          </div>
          <div>
            <dt>Visitas de la Ruta del mes</dt>
            <dd>{resumen ? resumen.ruta : '—'}</dd>
          </div>
          {todayQuotaTotal != null && (
            <div>
              <dt>Cupones que quedan hoy</dt>
              <dd>
                {todayQuotaLeft ?? 0} <span className="text-[0.55em] text-muted font-semibold tracking-normal">de {todayQuotaTotal}</span>
              </dd>
            </div>
          )}
        </dl>

        <div className="biz-dos">
          <div className="biz-pila">
            {business && business.account_kind !== 'events_only' && <CanjesInicio business={business} />}
            {news.length > 0 && (
              <section className="biz-card">
                <h2 className="biz-h mb-2 flex items-center gap-2.5">
                  Novedades
                  {sinNoticias > 0 && <span className="biz-pill is-ok">{sinNoticias} {sinNoticias === 1 ? 'nueva' : 'nuevas'}</span>}
                </h2>
                {news.map((n) => (
                  <div key={n.id} className="biz-fila">
                    <div className="biz-fila-t">
                      <b>{n.title}</b>
                      <span>{n.body}</span>
                    </div>
                    <span className="biz-fila-d">{new Date(n.created_at).toLocaleDateString('es-BO', { day: 'numeric', month: 'short' })}</span>
                  </div>
                ))}
              </section>
            )}
          </div>

          <section className="biz-card">
            <div className="flex items-baseline justify-between gap-3 mb-2">
              <h2 className="biz-h">Últimos canjes</h2>
              {redemptions.length > 0 && <Link href="/canjes" className="biz-enlace">Ver todos</Link>}
            </div>
            {redemptions.map((r) => (
              <div key={r.id} className="biz-fila">
                <span className="biz-fila-i"><Ticket size={20} aria-hidden /></span>
                <div className="biz-fila-t">
                  <b>{r.benefit?.name ?? 'Canje'}</b>
                  <span>{r.confirmed_via === 'local_code' ? 'Con el código del local' : `Código ${r.code}`}</span>
                </div>
                <span className="biz-fila-d">
                  {new Date(r.created_at).toLocaleDateString('es-BO', { day: 'numeric', month: 'short' })}
                  <br />
                  {new Date(r.created_at).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit', hour12: false })}
                </span>
              </div>
            ))}
            {redemptions.length === 0 && <p className="biz-p py-2">Todavía no hay canjes. Cuando alguien use un premio, lo ves aquí.</p>}
          </section>
        </div>

        {/* El detalle sigue disponible, pero cerrado: no abruma al entrar. */}
        {business && resumen && (
          <details className="biz-abre">
            <summary className="biz-card !py-5">
              <span className="biz-h">{mes ? `Ver el resumen completo de ${mes}` : 'Ver el resumen completo del mes'}</span>
              <ChevronRight size={22} aria-hidden />
            </summary>
            <div className="mt-3.5">
              <ResumenMes businessId={business.id} datos={resumen} />
            </div>
          </details>
        )}
        {business && (
          <details className="biz-abre">
            <summary className="biz-card !py-5">
              <span className="biz-h">Mis clientes más fieles</span>
              <ChevronRight size={22} aria-hidden />
            </summary>
            <div className="mt-3.5">
              <ClientesFieles businessId={business.id} />
            </div>
          </details>
        )}
      </div>
    </DashboardShell>
  );
}
