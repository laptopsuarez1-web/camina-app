'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Puerta } from '@/components/biz/piezas';
import { supabase } from '@/lib/supabase';
import { mensajeError } from '@/lib/errors';
import PasswordInput from '@/components/PasswordInput';
import { entrarAlPanel, sesionDelPanel } from '@/lib/cuenta';

const EMAIL_KEY = 'camina_comercio_email';

const SOPORTE_WHATSAPP = `https://wa.me/59162714286?text=${encodeURIComponent('Hola! Tengo una consulta sobre el panel de comercios de Camina.')}`;

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);
  const router = useRouter();


  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { data, error } = await entrarAlPanel(email, password);
    if (error) {
      setLoading(false);
      setError(mensajeError(error));
      return;
    }

    try { localStorage.setItem(EMAIL_KEY, email.trim()); } catch {}
    await irAlPanel(data.session?.user.id);
  }

  // No mandamos siempre a /inicio: un admin sin comercio propio va a /admin, y quien
  // no tiene comercio ni datos de alta guardados va a /registro a cargar el suyo.
  async function irAlPanel(userId: string | undefined) {
    const { data: adminCheck } = await supabase.rpc('is_admin');
    // limit(1): una cuenta puede tener varios locales y maybeSingle fallaría con más de uno.
    const { data: propios } = userId
      ? await supabase.from('businesses').select('id').eq('owner_user_id', userId).limit(1)
      : { data: null };
    const ownBusiness = propios?.[0] ?? null;
    // Quien es partner (embajador) y no tiene comercio va a su panel de partners.
    const { data: partnerRow } = userId && !ownBusiness && !adminCheck
      ? await supabase.from('partners').select('id').eq('user_id', userId).maybeSingle()
      : { data: null };
    setLoading(false);
    if (partnerRow) {
      router.replace('/partners/panel');
      return;
    }
    // Un admin entra siempre a /admin, aunque su cuenta también tenga un local propio (desde ahí puede abrirlo).
    if (adminCheck) {
      router.replace('/admin');
      return;
    }
    if (!ownBusiness) {
      const { data: userData } = await supabase.auth.getUser();
      const tieneAlta = !!userData.user?.user_metadata?.pending_business || !!localStorage.getItem('camina_pending_business');
      const { data: staffBusinessId } = await supabase.rpc('claim_staff_invite');
      if (staffBusinessId) {
        router.replace('/canjes');
        return;
      }
      router.replace(tieneAlta ? '/inicio' : '/registro');
      return;
    }
    router.replace('/inicio');
  }

  // Si ya tiene la sesión abierta en este celular, entra directo a su panel. Si no, se acuerda del último correo.
  useEffect(() => {
    sesionDelPanel().then((session) => {
      if (session) {
        void irAlPanel(session.user.id);
        return;
      }
      try {
        const guardado = localStorage.getItem(EMAIL_KEY);
        if (guardado) setEmail(guardado);
      } catch {}
      setListo(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!listo) return <div className="min-h-screen bg-auth-bg biz" />;

  return (
    <Puerta>
      <h1>Entra a tu panel</h1>
      <p className="biz-puerta-s">Tus premios, tus canjes y tu plan en Camina.</p>
      <p className="biz-puerta-s">La cuenta del panel es aparte de la de la app.</p>
      <form onSubmit={handleLogin} className="mt-8 grid gap-4">
        <label>
          <span>Correo del comercio</span>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="email"
            placeholder="tucomercio@correo.com"
            required
          />
        </label>
        <div>
          <label>
            <span>Contraseña</span>
            <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </label>
          <Link href="/recuperar" className="biz-enlace inline-block mt-2.5">
            Olvidé mi contraseña
          </Link>
        </div>
        {error && <p className="biz-error" role="alert">{error}</p>}
        <button type="submit" disabled={loading} className="biz-btn !min-h-[56px]">
          {loading ? 'Ingresando…' : 'Iniciar sesión'}
        </button>
      </form>
      <div className="mt-9 pt-6 border-t border-line grid gap-3 justify-items-start text-[16px]">
        <p>
          ¿Todavía no tienes cuenta?{' '}
          <Link href="/registro" className="biz-enlace !text-[16px]">
            Sumar mi comercio
          </Link>
        </p>
        <Link href="/unirme" className="biz-enlace">
          Soy cajero de un comercio
        </Link>
        <a href={SOPORTE_WHATSAPP} target="_blank" rel="noopener noreferrer" className="biz-enlace">
          Escribirnos por WhatsApp
        </a>
      </div>
    </Puerta>
  );
}
