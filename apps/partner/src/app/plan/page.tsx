'use client';

import { useState } from 'react';
import { type BusinessPlan } from '@/lib/supabase';
import { PLANS, PAYMENT_QR, WHATSAPP_NUMBER } from '@/lib/plans';
import { Planes } from '@/components/biz/piezas';
import { PaymentModal } from '@/components/PaymentModal';
import { useBusinessAuth } from '@/hooks/useBusinessAuth';
import { DashboardShell, TopBar } from '@/components/DashboardShell';

export default function PlanPage() {
  const { business } = useBusinessAuth();
  const [confirmId, setConfirmId] = useState<BusinessPlan | null>(null);
  const [payingId, setPayingId] = useState<BusinessPlan | null>(null);
  const pending = PLANS.find((p) => p.id === confirmId);
  const paying = PLANS.find((p) => p.id === payingId);
  const payingQr = payingId ? PAYMENT_QR[payingId] : undefined;

  function selectPlan(planId: BusinessPlan) {
    if (PAYMENT_QR[planId]) {
      setPayingId(planId);
    } else {
      setConfirmId(planId);
    }
  }

  function requestDowngradeLink(planName: string) {
    const text = `Hola! Soy dueño de un comercio en Camina y quiero pasar al plan ${planName}.`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  }

  return (
    <DashboardShell>
      <TopBar title="Tu plan" subtitle="Cambia cuando quieras, sin permanencia." />

      {paying && payingQr && (
        <PaymentModal planName={paying.name} qr={payingQr} onClose={() => setPayingId(null)} />
      )}

      {pending && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-[340px] text-center">
            <p className="font-bold text-[16.5px] mb-2">Pasar a {pending.name}</p>
            <p className="text-muted text-[14px] mb-4.5">
              Bajar de plan no es inmediato: si todavía te queda período pagado del plan actual, el cambio se
              aplica recién cuando termine ese mes. Escríbenos y coordinamos.
            </p>
            <a
              href={requestDowngradeLink(pending.name)}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full rounded-xl py-2.5 font-semibold text-[14.5px] mb-2"
              style={{ background: '#25D366', color: '#fff' }}
            >
              Pedirlo por WhatsApp
            </a>
            <button
              onClick={() => setConfirmId(null)}
              className="w-full bg-bg text-muted border border-line rounded-xl py-2.5 font-semibold text-[14.5px]"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      <Planes actual={business?.plan} boton={(n) => `Cambiar a ${n}`} onElegir={selectPlan} />
    </DashboardShell>
  );
}
