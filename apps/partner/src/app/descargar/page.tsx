'use client';

import { useEffect, useState } from 'react';
import { ANDROID_INSTALL_URL, IOS_INSTALL_URL } from '@/lib/app-links';
import { esNavegadorInterno, linkTiendaInterno } from '@/lib/in-app';
import StoreLink, { AyudaInterno } from '@/components/StoreLink';

// caminaapp.com/descargar: el link del QR de los carteles, stickers y volantes.
// Un solo QR para todos: en iPhone manda a la App Store y en Android a Google Play. En computadora (o si
// todavía no hay link de una tienda) muestra los dos botones. Los links salen de NEXT_PUBLIC_IOS_INSTALL_URL y
// NEXT_PUBLIC_ANDROID_INSTALL_URL, así que al salir la app solo se cambian esas variables y los QR impresos siguen sirviendo.
export default function DescargarPage() {
  const [os, setOs] = useState<'ios' | 'android' | 'other' | null>(null);
  const [interno, setInterno] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    const detected = /iphone|ipad|ipod/i.test(ua) ? 'ios' : /android/i.test(ua) ? 'android' : 'other';
    const target = detected === 'ios' ? IOS_INSTALL_URL : detected === 'android' ? ANDROID_INSTALL_URL : '';
    if (target) {
      if (esNavegadorInterno() && detected !== 'other') {
        // Instagram/Facebook no abren el link https de la tienda: se prueba el esquema directo y, si no abre, se muestra el aviso.
        window.location.href = linkTiendaInterno(detected, target);
        const t = setTimeout(() => {
          setInterno(true);
          setOs(detected);
        }, 1200);
        return () => clearTimeout(t);
      }
      window.location.replace(target);
      return;
    }
    const t = setTimeout(() => setOs(detected), 0);
    return () => clearTimeout(t);
  }, []);

  const btn = 'rounded-xl py-3.5 px-8 font-bold text-[15px] block w-full max-w-[300px] mx-auto';

  return (
    <div className="min-h-screen bg-auth-bg biz biz-auth flex flex-col items-center justify-center px-6 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/camina-logo.png" alt="Camina" width={84} height={84} className="rounded-full mb-5" />
      <p className="text-white font-bold text-[22px] mb-2">Descarga Camina</p>
      <p className="text-auth-muted text-[14px] mb-7 max-w-[320px] leading-5">
        Sal a caminar, suma Puntos con tus pasos y recibe premios en locales de tu ciudad.
      </p>
      {os === null ? (
        <p className="text-auth-muted text-[13px]">Abriendo la tienda…</p>
      ) : (
        <div className="flex flex-col gap-3 w-full items-center">
          {IOS_INSTALL_URL ? (
            <StoreLink href={IOS_INSTALL_URL} className={`${btn} bg-mint text-mint-dark`}>
              Descargar en App Store
            </StoreLink>
          ) : (
            <p className="text-white font-semibold text-[15px]">
              App Store
            </p>
          )}
          {ANDROID_INSTALL_URL && os !== 'ios' ? (
            <StoreLink href={ANDROID_INSTALL_URL} className={`${btn} bg-white/10 text-white border border-white/20`}>
              Descargar en Google Play
            </StoreLink>
          ) : null}
          {interno && <AyudaInterno href={os === 'ios' ? IOS_INSTALL_URL : ANDROID_INSTALL_URL} />}
        </div>
      )}
    </div>
  );
}
