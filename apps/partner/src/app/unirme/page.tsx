'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { mensajeError } from '@/lib/errors';
import PasswordInput from '@/components/PasswordInput';
import { entrarAlPanel } from '@/lib/cuenta';
import { Puerta } from '@/components/biz/piezas';

// Página para cajeros: crean su cuenta con el correo con el que los invitó el comercio.
export default function UnirmePage() {
  const [email, setEmail] = useState(() =>
    typeof window === 'undefined' ? '' : (new URLSearchParams(window.location.search).get('email') ?? '')
  );
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // El link del correo de invitación trae el correo ya escrito (arriba, en el estado inicial).

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    // Con el link de la invitación (trae un código) la cuenta se crea ya confirmada y entra directo.
    const token = new URLSearchParams(window.location.search).get('t');
    const { data, error: altaErr } = await supabase.functions.invoke('panel-email', {
      body: { action: token ? 'staff_signup' : 'panel_signup', email: email.trim(), password, token },
    });
    const alta = data as { error?: string; exists?: boolean } | null;
    if (altaErr || alta?.error) {
      setLoading(false);
      setError(alta?.error ?? 'No pudimos crear la cuenta. Intenta de nuevo.');
      return;
    }
    const { error: loginErr } = await entrarAlPanel(email, password);
    setLoading(false);
    if (loginErr) {
      setError(alta?.exists ? 'Ese correo ya tiene cuenta en el panel. Escribe esa contraseña, o usa "Olvidé mi contraseña" en el inicio de sesión.' : mensajeError(loginErr));
      return;
    }
    window.location.href = '/canjes';
  }


  return (
    <Puerta>
      <>
          <h1>Soy cajero</h1>
          <p className="biz-puerta-s">
            Crea tu cuenta con el <b className="text-text">mismo correo</b> con el que te invitó el comercio.
          </p>
          <form onSubmit={submit} className="mt-8 grid gap-4">
            <label>
              <span>Tu correo</span>
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" required />
            </label>
            <label>
              <span>Contraseña</span>
              <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 8 caracteres" autoComplete="new-password" minLength={8} required />
            </label>
            {error && <p className="biz-error" role="alert">{error}</p>}
            <button type="submit" disabled={loading} className="biz-btn !min-h-[56px]">
              {loading ? 'Creando…' : 'Crear mi cuenta'}
            </button>
          </form>
          <Link href="/login" className="biz-enlace inline-block mt-7">
            Ya tengo cuenta, iniciar sesión
          </Link>
      </>
    </Puerta>
  );
}
