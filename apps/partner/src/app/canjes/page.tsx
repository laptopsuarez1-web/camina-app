'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { Check, Ticket, X } from 'lucide-react';
import { supabase, type Redemption } from '@/lib/supabase';
import { useBusinessAuth } from '@/hooks/useBusinessAuth';
import { DashboardShell, TopBar } from '@/components/DashboardShell';
import { mensajeError } from '@/lib/errors';

export default function CanjesPage() {
  const { business, role } = useBusinessAuth();
  const esCajero = role === 'cashier';
  const [codeInput, setCodeInput] = useState('');
  const [result, setResult] = useState<{ ok: boolean; msg: string; premio?: string } | null>(null);
  const [checking, setChecking] = useState(false);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  // Código de 4 números del local: se lo dice al cliente en la caja y el cliente lo escribe en la app.
  const [localCode, setLocalCode] = useState<string | null>(null);
  // Sucursales (0134): cada una con su código. Sin sucursales (o sin la tabla) la lista queda vacía.
  const [branchCodes, setBranchCodes] = useState<{ id: string; name: string; code: string }[]>([]);
  const [changing, setChanging] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  // El bloque de 6 dígitos solo sirve si el local tiene premios online activos.
  const [hasOnline, setHasOnline] = useState(false);
  // Filtros de la lista (solo cambian lo que se ve; no tocan ningún canje).
  const [fEstado, setFEstado] = useState<'todos' | Redemption['status']>('todos');
  const [fPremio, setFPremio] = useState('todos');
  const [fBuscar, setFBuscar] = useState('');
  const [mostrar, setMostrar] = useState(30);

  const loadRedemptions = useCallback(async () => {
    if (!business) return;
    const { data } = await supabase
      .from('redemptions')
      .select('id, code, status, created_at, confirmed_at, benefit_id, loyalty_free, confirmed_via, benefit:benefits(name)')
      .eq('business_id', business.id)
      .order('created_at', { ascending: false })
      .limit(300);
    setRedemptions((data as unknown as Redemption[]) ?? []);
  }, [business]);

  useEffect(() => {
    loadRedemptions();
  }, [loadRedemptions]);

  useEffect(() => {
    if (!business) return;
    supabase
      .from('business_local_codes')
      .select('code')
      .eq('business_id', business.id)
      .maybeSingle()
      .then(({ data }) => setLocalCode(data?.code ?? null));
    Promise.all([
      supabase.from('business_branches').select('id, name').eq('business_id', business.id).order('created_at'),
      supabase.from('business_branch_codes').select('branch_id, code').eq('business_id', business.id),
    ]).then(([br, cod]) => {
      if (br.error || cod.error) return setBranchCodes([]);
      const codes = new Map(((cod.data ?? []) as { branch_id: string; code: string }[]).map((c) => [c.branch_id, c.code]));
      setBranchCodes(((br.data ?? []) as { id: string; name: string }[]).flatMap((b) => (codes.has(b.id) ? [{ id: b.id, name: b.name, code: codes.get(b.id)! }] : [])));
    });
  }, [business]);

  useEffect(() => {
    if (!business) return;
    supabase
      .from('benefits')
      .select('id', { count: 'exact', head: true })
      .eq('business_id', business.id)
      .eq('online', true)
      .eq('active', true)
      .then(({ count }) => setHasOnline((count ?? 0) > 0));
  }, [business]);

  async function changeLocalCode() {
    if (!business || changing) return;
    if (!window.confirm('¿Cambiar el código del local? El anterior deja de servir y tienes que avisarle el nuevo a tu equipo.')) return;
    setChanging(true);
    setCodeError(null);
    const { data, error } = await supabase.rpc('reset_local_code', { p_business_id: business.id });
    setChanging(false);
    if (error) setCodeError(mensajeError(error));
    else setLocalCode(data as string);
  }

  async function checkCode() {
    if (!business) return;
    const clean = codeInput.trim();
    if (clean.length !== 6) {
      setResult({ ok: false, msg: 'El código tiene que tener 6 dígitos.' });
      return;
    }
    setChecking(true);
    const { data, error } = await supabase.rpc('confirm_redemption_code', {
      p_business_id: business.id,
      p_code: clean,
    });
    if (error) {
      setChecking(false);
      setResult({ ok: false, msg: mensajeError(error) });
      return;
    }
    // Se muestra qué premio corresponde a este código, para no entregar otro por error.
    const benefitId = (data as { benefit_id?: string } | null)?.benefit_id;
    const conTarjeta = !!(data as { loyalty_free?: boolean } | null)?.loyalty_free;
    let premio: string | undefined;
    if (benefitId) {
      const { data: b } = await supabase.from('benefits').select('name, with_purchase').eq('id', benefitId).maybeSingle();
      const bb = b as { name?: string; with_purchase?: string | null } | null;
      // Premio con tu compra: se recuerda que va con la compra, para cobrarla.
      premio = bb?.name ? (bb.with_purchase ? `${bb.name}, ${bb.with_purchase}` : bb.name) : undefined;
    }
    setChecking(false);
    setResult({
      ok: true,
      msg: conTarjeta
        ? `Código ${clean} válido. Canje con tarjeta de fidelidad: este premio va gratis. Entrega:`
        : premio ? `Código ${clean} válido. Entrega:` : `Código ${clean} válido. Entrega el beneficio.`,
      premio,
    });
    setCodeInput('');
    loadRedemptions();
  }

  const premios = useMemo(() => [...new Set(redemptions.map((r) => r.benefit?.name).filter(Boolean) as string[])].sort(), [redemptions]);
  const filtrados = useMemo(
    () =>
      redemptions.filter(
        (r) =>
          (fEstado === 'todos' || r.status === fEstado) &&
          (fPremio === 'todos' || r.benefit?.name === fPremio) &&
          (!fBuscar.trim() || (r.code ?? '').includes(fBuscar.trim())),
      ),
    [redemptions, fEstado, fPremio, fBuscar],
  );
  const ESTADO: Record<Redemption['status'], string> = { confirmed: 'Confirmado', pending: 'Pendiente', expired: 'Vencido', cancelled: 'Cancelado' };
  function descargarCsv() {
    const filas = [['Fecha', 'Hora', 'Premio', 'Código', 'Estado', 'Cómo se confirmó', 'Premio de tarjeta']].concat(
      filtrados.map((r) => {
        const d = new Date(r.created_at);
        return [
          d.toLocaleDateString('es-BO'),
          d.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit', hour12: false }),
          r.benefit?.name ?? '',
          r.confirmed_via === 'local_code' ? '' : (r.code ?? ''),
          ESTADO[r.status] ?? r.status,
          r.status === 'confirmed' ? (r.confirmed_via === 'local_code' ? 'Código del local' : 'Código del cliente') : '',
          r.loyalty_free ? 'Sí' : '',
        ];
      }),
    );
    const csv = '\ufeff' + filas.map((f) => f.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `canjes-${(business?.name ?? 'camina').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <DashboardShell>
      <TopBar
        title={esCajero ? 'Validar canjes' : 'Canjes'}
        subtitle={esCajero ? `Entraste como cajero de ${business?.name ?? 'tu comercio'}. Aquí ves los canjes y validas los códigos.` : 'Cada canje queda aquí, con su premio y cómo se confirmó.'}
      />

      <div className="biz-dos mb-[22px]">
        <section className="biz-boleto">
          <div>
            <h2 className="biz-boleto-t">{branchCodes.length > 0 ? `Código de ${business?.branch_label?.trim() || 'tu local principal'}` : esCajero ? 'Código del local' : 'Código de tu local'}</h2>
            <span className="biz-codigo" aria-label={localCode ? `Código del local ${localCode.split('').join(' ')}` : 'Sin código'}>{localCode ?? '····'}</span>
            <p className="biz-boleto-d !max-w-[56ch]">
              Dile este código al cliente en la caja. Lo escribe en la app, estando en {esCajero ? 'el' : 'tu'} local, y el canje queda confirmado al instante
              {esCajero ? '.' : ': no hace falta que abras el panel. Si se filtró, cámbialo cuando quieras.'}
            </p>
            {!esCajero && (
              <button type="button" onClick={changeLocalCode} disabled={changing || !localCode} className="biz-boleto-a">
                {changing ? 'Cambiando…' : 'Cambiar código'}
              </button>
            )}
            {codeError && <p className="mt-2.5 text-[15px] text-[#f8c08d]">{codeError}</p>}
          </div>
          {branchCodes.length > 0 && (
            <div>
              <h2 className="biz-boleto-t">Códigos de tus sucursales</h2>
              <p className="biz-boleto-d !max-w-none mt-1">Cada sucursal tiene el suyo: el cliente escribe el de la sucursal donde está.{!esCajero && ' Se cambian en Sucursales.'}</p>
              {branchCodes.map((b) => (
                <div key={b.id} className="flex items-center justify-between gap-4 mt-3">
                  <span className="text-[16px] font-semibold truncate">{b.name}</span>
                  <span aria-label={`Código ${b.code.split('').join(' ')}`} className="text-[30px] font-extrabold tracking-[0.06em] leading-none text-[#cdbfff]">{b.code}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {hasOnline && (
          <section className="biz-card">
            <h2 className="biz-h">Confirmar código de 6 dígitos</h2>
            <p className="biz-p mt-1.5 mb-4">
              Solo para premios online (WhatsApp y redes) o clientes con una versión anterior de la app. En tu local se confirman solos con el código de 4 números.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <input
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setResult(null);
                }}
                onKeyDown={(e) => e.key === 'Enter' && checkCode()}
                inputMode="numeric"
                aria-label="Código de 6 dígitos"
                placeholder="000000"
                className="flex-1 min-w-[150px] bg-white border border-line px-4 !text-[22px] font-bold tracking-[0.2em] text-center"
              />
              <button type="button" onClick={checkCode} disabled={checking} className="biz-btn">
                {checking ? 'Validando…' : 'Validar'}
              </button>
            </div>
            {result && (
              <div role="status" className={`mt-4 flex items-start gap-2.5 rounded-2xl px-4 py-3.5 text-[15px] ${result.ok ? 'bg-aqua-light' : 'bg-warn-light'}`} style={{ color: result.ok ? 'var(--c-ok-text)' : 'var(--c-warn-text)' }}>
                {result.ok ? <Check size={20} className="shrink-0 mt-px" /> : <X size={20} className="shrink-0 mt-px" />}
                <span>
                  {result.msg}
                  {result.premio && <strong className="block text-[20px] leading-tight mt-1">{result.premio}</strong>}
                </span>
              </div>
            )}
          </section>
        )}
        {!hasOnline && (
          <section className="biz-card">
            <h2 className="biz-h mb-3">Cómo se canjea</h2>
            <ol className="list-decimal pl-5 grid gap-2.5 text-[15.5px] leading-[1.5] marker:font-bold">
              <li>La persona elige el premio en la app, en {esCajero ? 'el' : 'tu'} local.</li>
              <li>Le dices el código de 4 números.</li>
              <li>Ve «Canje confirmado» y le entregas el premio.</li>
            </ol>
          </section>
        )}
      </div>

      <div className="biz-filtros">
        <div className="biz-seg" role="group" aria-label="Estado">
          {(['todos', 'confirmed', 'pending', 'expired'] as const).map((e) => (
            <button key={e} type="button" aria-pressed={fEstado === e} className={fEstado === e ? 'is-on' : ''} onClick={() => setFEstado(e)}>
              {e === 'todos' ? 'Todos' : e === 'confirmed' ? 'Confirmados' : e === 'pending' ? 'Pendientes' : 'Vencidos'}
            </button>
          ))}
        </div>
        <select value={fPremio} onChange={(e) => setFPremio(e.target.value)} aria-label="Filtrar por premio" className="bg-card border border-line px-3 py-2 text-[14.5px]">
          <option value="todos">Todos los premios</option>
          {premios.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <input value={fBuscar} onChange={(e) => setFBuscar(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="Buscar código" aria-label="Buscar por código" className="bg-card border border-line px-3 py-2 text-[14.5px] es-buscar" />
        <button type="button" onClick={descargarCsv} disabled={filtrados.length === 0} className="biz-btn is-quieto is-chico sm:ml-auto">
          Descargar CSV
        </button>
      </div>

      <section className="biz-card !py-3">
        {filtrados.slice(0, mostrar).map((r) => {
          const d = new Date(r.created_at);
          return (
            <div key={r.id} className="biz-fila">
              <span className="biz-fila-i es-ancho"><Ticket size={20} aria-hidden /></span>
              <div className="biz-fila-t sm:flex sm:items-center sm:gap-6">
                <div className="flex-1 min-w-0">
                  <b>
                    {r.benefit?.name ?? 'Canje'}
                    {r.loyalty_free && <em className="biz-pill is-off not-italic sm:ml-2 align-middle">Premio de tarjeta</em>}
                  </b>
                  <span>{r.confirmed_via === 'local_code' ? 'Con el código del local' : `Código ${r.code}`}</span>
                </div>
                <span className="sm:w-[150px]">
                  {d.toLocaleDateString('es-BO', { day: 'numeric', month: 'short' })}, {d.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit', hour12: false })}
                </span>
              </div>
              <span className={`biz-pill ${r.status === 'confirmed' ? 'is-ok' : r.status === 'pending' ? '' : 'is-off'}`}>
                {r.status === 'confirmed' && <Check size={14} strokeWidth={3} aria-hidden />}
                {ESTADO[r.status]}
              </span>
            </div>
          );
        })}
        {redemptions.length === 0 && <p className="biz-p py-4">Todavía no hay canjes. Cuando alguien canjee un premio en tu local, aparece aquí al instante.</p>}
        {redemptions.length > 0 && filtrados.length === 0 && <p className="biz-p py-4">Ningún canje coincide con estos filtros.</p>}
        {filtrados.length > mostrar && (
          <button type="button" onClick={() => setMostrar((m) => m + 30)} className="biz-btn is-quieto w-full my-3">
            Ver más canjes ({filtrados.length - mostrar})
          </button>
        )}
      </section>
    </DashboardShell>
  );
}
