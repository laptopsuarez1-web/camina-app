'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useBusinessAuth } from '@/hooks/useBusinessAuth';
import { DashboardShell, TopBar } from '@/components/DashboardShell';
import { mensajeError } from '@/lib/errors';
import { avisarPorCorreo } from '@/lib/email';

interface Staff {
  id: string;
  email: string;
  user_id: string | null;
  created_at: string;
}

export default function EquipoPage() {
  const { business, role } = useBusinessAuth();
  const [staff, setStaff] = useState<Staff[]>([]);
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!business) return;
    const { data } = await supabase
      .from('business_staff')
      .select('id, email, user_id, created_at')
      .eq('business_id', business.id)
      .order('created_at');
    setStaff((data as Staff[]) ?? []);
  }, [business]);

  useEffect(() => {
    load();
  }, [load]);

  async function add() {
    if (!business) return;
    setSaving(true);
    setMsg(null);
    const { error } = await supabase.rpc('add_staff', { p_business_id: business.id, p_email: email });
    setSaving(false);
    if (error) {
      setMsg({ ok: false, text: mensajeError(error) });
      return;
    }
    const enviado = await avisarPorCorreo('staff_invite', business.id, email);
    const invitado = email.trim();
    setEmail('');
    setMsg({
      ok: true,
      text: enviado
        ? `Listo. Le mandamos un correo a ${invitado} con el link para crear su cuenta.`
        : `Listo, pero no pudimos mandarle el correo. Pasale este link por WhatsApp: ${window.location.origin}/unirme?email=${encodeURIComponent(invitado)}`,
    });
    load();
  }

  async function remove(id: string) {
    await supabase.rpc('remove_staff', { p_staff_id: id });
    load();
  }

  if (role === 'cashier') return <DashboardShell>{null}</DashboardShell>;

  return (
    <DashboardShell>
      <TopBar title="Mi equipo" subtitle="Dale acceso a tus cajeros para que vean el código del local y atiendan canjes sin usar tu contraseña." />
      <div className="biz-dos">
        <div className="biz-pila">
                <div className="bg-card border border-line rounded-2xl p-5 mb-5">
          <label className="block mb-3">
            <span className="block text-[14px] font-semibold mb-1.5">Correo del empleado</span>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder="empleado@correo.com"
              className="w-full bg-white border border-line rounded-xl px-3 py-2.5 text-[15px]"
            />
          </label>
          {msg && <p className={`text-[14px] mb-3 ${msg.ok ? 'text-[var(--c-ok-text)]' : 'text-warn'}`}>{msg.text}</p>}
          <button
            onClick={add}
            disabled={saving || !email.includes('@')}
            className="biz-btn w-full"
          >
            {saving ? 'Invitando…' : 'Invitar'}
          </button>
        </div>

        {staff.length > 0 && (
          <div className="bg-card border border-line rounded-2xl overflow-hidden">
            {staff.map((s, i) => (
              <div key={s.id} className={`p-4 flex items-center justify-between gap-3 ${i < staff.length - 1 ? 'border-b border-line' : ''}`}>
                <div className="min-w-0">
                  <p className="font-semibold text-[15px] truncate">{s.email}</p>
                  <p className="text-[13px]" style={{ color: s.user_id ? 'var(--c-ok-text)' : 'var(--c-warn-text)' }}>
                    {s.user_id ? 'Activo' : 'Invitado · falta que cree su cuenta'}
                  </p>
                </div>
                <button onClick={() => remove(s.id)} className="biz-btn is-quieto is-chico">
                  Quitar
                </button>
              </div>
            ))}
          </div>
        )}
        </div>
        <div className="bg-card border border-line rounded-2xl p-4 text-[14.5px] leading-[1.5]">
          <h2 className="biz-h mb-2.5">Cómo funciona</h2>
          <ol className="text-muted list-decimal pl-4 flex flex-col gap-0.5">
            <li>Escribe el correo de tu empleado y toca &ldquo;Invitar&rdquo;.</li>
            <li>Tu empleado entra a <strong>caminaapp.com/unirme</strong>, crea su cuenta con ese correo y confirma el mail.</li>
            <li>Al entrar, ve <strong>solo la pantalla de canjes</strong>: escribe el código y confirma. No ve estadísticas ni planes.</li>
          </ol>
          <p className="text-muted mt-1.5">Puedes tener hasta 5 cajeros y sacarles el acceso cuando quieras.</p>
        </div>
      </div>
    </DashboardShell>
  );
}
