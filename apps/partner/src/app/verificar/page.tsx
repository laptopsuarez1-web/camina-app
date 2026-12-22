'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Puerta } from '@/components/biz/piezas';
import { supabase } from '@/lib/supabase';

// Página a la que lleva el link del correo "Verifica tu correo". No pide sesión.
export default function VerificarPage() {
  const [estado, setEstado] = useState<'cargando' | 'ok' | 'error'>('cargando');

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('t') ?? '';
    supabase.functions
      .invoke('panel-email', { body: { action: 'verify', token } })
      .then(({ error }) => setEstado(error ? 'error' : 'ok'))
      .catch(() => setEstado('error'));
  }, []);

  return (
    <Puerta>
      <h1>{estado === 'cargando' ? 'Verificando tu correo…' : estado === 'ok' ? 'Correo verificado' : 'El link no sirve'}</h1>
      {estado !== 'cargando' && (
        <>
          <p className="biz-puerta-s">
            {estado === 'ok' ? 'Listo, ya está confirmado. Puedes seguir usando el panel.' : 'Puede haber vencido. Entra al panel, abre Mi cuenta y pide otro código de verificación.'}
          </p>
          <Link href="/inicio" className="biz-btn mt-8">
            Ir al panel
          </Link>
        </>
      )}
    </Puerta>
  );
}
