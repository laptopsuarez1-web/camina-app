'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Puerta } from '@/components/biz/piezas';
import { supabase } from '@/lib/supabase';
import { mensajeError } from '@/lib/errors';

export default function RecuperarPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/actualizar-clave`,
    });
    setLoading(false);
    // Por seguridad no decimos si el email existe o no — siempre mostramos el
    // mismo mensaje, así nadie puede usar esto para adivinar qué cuentas existen.
    if (error) {
      setError(mensajeError(error));
      return;
    }
    setSent(true);
  }

  return (
    <Puerta>
      <h1>{sent ? 'Revisa tu correo' : 'Recupera tu contraseña'}</h1>
      {sent ? (
        <p className="biz-puerta-s">
          Si <b className="text-text">{email.trim()}</b> tiene una cuenta en Camina, te mandamos un link para elegir una contraseña nueva. Mira también la carpeta de spam.
        </p>
      ) : (
        <>
          <p className="biz-puerta-s">Escribe el correo con el que te registraste y te mandamos un link para poner una contraseña nueva.</p>
          <form onSubmit={handleSubmit} className="mt-8 grid gap-4">
            <label>
              <span>Tu correo</span>
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" required />
            </label>
            {error && <p className="biz-error" role="alert">{error}</p>}
            <button type="submit" disabled={loading} className="biz-btn !min-h-[56px]">
              {loading ? 'Enviando…' : 'Mandar link'}
            </button>
          </form>
        </>
      )}
      <Link href="/login" className="biz-enlace inline-block mt-7">
        Volver a iniciar sesión
      </Link>
    </Puerta>
  );
}
