'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, type BusinessPlan } from '@/lib/supabase';
import { useBusinessAuth } from '@/hooks/useBusinessAuth';
import { PLANS, PAYMENT_QR } from '@/lib/plans';
import { Planes } from '@/components/biz/piezas';
import { PaymentModal } from '@/components/PaymentModal';

// Pantalla que ve un comercio nuevo antes de entrar al panel: elige empezar gratis o un plan de pago.
export default function ElegirPlanPage() {
  const { session, business, role, loading } = useBusinessAuth();
  const router = useRouter();
  const [payingId, setPayingId] = useState<BusinessPlan | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!session) router.replace('/login');
    else if (!business || role !== 'owner' || business.account_kind === 'events_only' || business.plan_onboarded) router.replace('/inicio');
  }, [loading, session, business, role, router]);

  async function finish() {
    if (!business) return;
    setSaving(true);
    setError(null);
    const { error: e } = await supabase.from('businesses').update({ plan_onboarded: true }).eq('id', business.id);
    setSaving(false);
    if (e) {
      setError('No pudimos guardar tu elección. Intenta de nuevo.');
      return;
    }
    router.replace('/inicio');
  }

  const paying = PLANS.find((p) => p.id === payingId);
  const payingQr = payingId ? PAYMENT_QR[payingId] : undefined;

  if (loading || !business) {
    return <div className="min-h-screen flex items-center justify-center text-muted">Cargando…</div>;
  }

  return (
    <div className="min-h-screen bg-bg flex justify-center biz">
      {paying && payingQr && (
        <PaymentModal
          planName={paying.name}
          qr={payingQr}
          doneLabel="Listo, ya mandé el pago — entrar al panel"
          onClose={() => {
            setPayingId(null);
            finish();
          }}
        />
      )}
      <main className="w-full max-w-[1060px] px-5 py-8 sm:py-14">
        <p className="biz-puerta-marca mb-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/camina-logo.png" alt="" />
          Camina
        </p>
        <h1 className="text-[clamp(32px,4.6vw,56px)] font-[760] leading-[1.03]">Tu ficha está lista, {business.name}. Elige tu plan</h1>
        <p className="mt-4 mb-9 text-[17px] leading-[1.5] text-muted max-w-[56ch]">
          Con un plan de pago tu local se ve más y recibe más clientes. Pagas con el QR y cambias cuando quieras, sin permanencia.
        </p>

        <Planes ocultar="primer_paso" boton={(n) => `Elegir ${n}`} onElegir={setPayingId} ocupado={saving} />

        {/* El plan gratis, aparte y más chico. */}
        <div className="biz-card mt-[18px] flex flex-col sm:flex-row sm:items-center gap-4">
          <p className="flex-1 biz-p">
            <b className="text-text">Primer Paso (gratis):</b> apareces en el mapa con un premio gratis y hasta dos más a elección, mínimo 3 cupones por día y sin estadísticas.
          </p>
          <button type="button" onClick={() => finish()} disabled={saving} className="biz-btn is-quieto">
            {saving ? 'Entrando…' : 'Seguir con el plan gratis'}
          </button>
        </div>

        {error && <p className="biz-error mt-4" role="alert">{error}</p>}

        <p className="biz-p mt-6 max-w-[68ch]">
          Los planes de pago se activan cuando confirmamos tu transferencia (te pedimos el comprobante por WhatsApp). Mientras tanto puedes usar el panel.
        </p>
      </main>
    </div>
  );
}
