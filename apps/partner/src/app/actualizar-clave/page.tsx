'use client';

import { useEffect, useState } from 'react';
import { Puerta } from '@/components/biz/piezas';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { mensajeError } from '@/lib/errors';
import PasswordInput from '@/components/PasswordInput';

export default function ActualizarClavePage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // El link del correo trae el token de recuperación en la URL — supabase-js
    // lo detecta solo y arma una sesión temporal (PASSWORD_RECOVERY). Sin esa
    // sesión no se puede llamar updateUser(), por eso esperamos a que esté.
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setReady(true);
    });
    // Link del panel (?th=...): se canjea por una sesión de recuperación.
    const th = new URLSearchParams(window.location.search).get('th');
    if (th) {
      supabase.auth.verifyOtp({ type: 'recovery', token_hash: th }).then(({ error }) => {
        if (error) setError('Este link ya se usó o venció. Pide uno nuevo.');
        else setReady(true);
        window.history.replaceState(null, '', window.location.pathname);
      });
    } else {
      supabase.auth.getSession().then(({ data }) => {
        if (data.session) setReady(true);
      });
    }
    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setError('La contraseña necesita al menos 8 caracteres.');
      return;
    }
    setLoading(true);
    setError(null);
    const { data: updated, error } = await supabase.auth.updateUser({ password });
    if (error) {
      setLoading(false);
      setError(mensajeError(error));
      return;
    }

    const userId = updated.user?.id;
    const { data: adminCheck } = await supabase.rpc('is_admin');
    // limit(1): una cuenta puede tener varios locales y maybeSingle fallaría con más de uno.
    const { data: propios } = userId
      ? await supabase.from('businesses').select('id').eq('owner_user_id', userId).limit(1)
      : { data: null };
    const ownBusiness = propios?.[0] ?? null;
    setLoading(false);
    setDone(true);
    const target = !ownBusiness && adminCheck ? '/admin' : '/inicio';
    setTimeout(() => router.replace(target), 1500);
  }

  return (
    <Puerta>
      <h1>Elige una contraseña nueva</h1>
      {done ? (
        <p className="biz-puerta-s">Listo, te llevamos a tu panel…</p>
      ) : !ready ? (
        <p className="biz-puerta-s">{error ?? 'Abre esta página desde el link que te mandamos por correo. Funciona una sola vez y por poco tiempo.'}</p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 grid gap-4">
          <label>
            <span>Contraseña nueva</span>
            <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 8 caracteres" autoComplete="new-password" required />
          </label>
          {error && <p className="biz-error" role="alert">{error}</p>}
          <button type="submit" disabled={loading} className="biz-btn !min-h-[56px]">
            {loading ? 'Guardando…' : 'Guardar y entrar'}
          </button>
        </form>
      )}
    </Puerta>
  );
}
