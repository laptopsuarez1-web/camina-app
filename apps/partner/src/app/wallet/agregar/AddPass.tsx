'use client';

import { useEffect, useState } from 'react';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN = /^[0-9a-f]{32,128}$/i;

export function AddPass({ serial, token }: { serial: string; token: string }) {
  const valid = UUID.test(serial) && TOKEN.test(token);
  const passUrl = `/wallet/pase/${serial}?t=${token}`;
  const [os, setOs] = useState<'ios' | 'other' | null>(null);

  useEffect(() => {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const t = setTimeout(() => setOs(ios ? 'ios' : 'other'), 0);
    // En el iPhone el pase se abre solo: aparece la hoja de Apple con "Agregar". El botón queda por si la persona la cerró.
    const go = valid && ios ? setTimeout(() => window.location.assign(new URL(passUrl, window.location.href).toString()), 350) : undefined;
    return () => {
      clearTimeout(t);
      if (go) clearTimeout(go);
    };
  }, [valid, passUrl]);

  return (
    <main className="min-h-screen bg-[#1C1030] flex flex-col items-center justify-center px-6 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/wallet/logo@3x.png" alt="Camina" width={180} height={48} className="mb-8" />
      <h1 className="text-white font-bold text-[24px] mb-2">Tu tarjeta Camina</h1>
      {!valid ? (
        <p className="text-white/60 text-[15px] max-w-[320px] leading-6">
          Este enlace está incompleto. Vuelve a Camina y toca otra vez &quot;Agregar a Apple Wallet&quot;.
        </p>
      ) : os === 'other' ? (
        <p className="text-white/60 text-[15px] max-w-[320px] leading-6">
          Abre la app de Camina en tu iPhone y toca &quot;Agregar a Apple Wallet&quot; en Tarjetas de fidelidad.
        </p>
      ) : (
        <>
          <p className="text-white/60 text-[15px] max-w-[320px] leading-6 mb-8">
            Tus pasos, sellos y Puntos, siempre a la mano en tu iPhone. Toca <span className="text-white">Agregar</span> en la
            ventana de Apple.
          </p>
          <a
            href={passUrl}
            className="flex items-center justify-center gap-2.5 rounded-xl bg-black border border-white/30 text-white font-semibold text-[16px] h-[52px] w-full max-w-[320px]"
          >
            <WalletIcon />
            Agregar a Apple Wallet
          </a>
          <p className="text-white/40 text-[13px] mt-4 max-w-[300px] leading-5">
            Cuando la agregues, vuelve a Camina. La tarjeta se actualiza sola durante el día.
          </p>
        </>
      )}
    </main>
  );
}

function WalletIcon() {
  return (
    <svg width="22" height="18" viewBox="0 0 22 18" aria-hidden="true">
      <rect x="0.5" y="0.5" width="21" height="17" rx="3.5" fill="#1c1c1e" stroke="#fff" strokeOpacity=".5" />
      <rect x="2.5" y="2.5" width="17" height="3" rx="1" fill="#62F0B6" />
      <rect x="2.5" y="5.5" width="17" height="3" rx="1" fill="#F6C945" />
      <rect x="2.5" y="8.5" width="17" height="3" rx="1" fill="#8B4FD1" />
    </svg>
  );
}
