'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { ArrowUpRight, Copy, ExternalLink } from 'lucide-react';
import { ANDROID_INSTALL_URL, IOS_INSTALL_URL } from '@/lib/app-links';
import { esNavegadorInterno, linkNavegadorExterno, linkTiendaInterno } from '@/lib/in-app';
import StoreLink from '@/components/StoreLink';

// Solo se carga en computadora: en el celular esta página debe abrir la tienda cuanto antes.
const EnCompu = dynamic(() => import('./EnCompu'), { ssr: false });

const PAGINA = 'https://caminaapp.com/descargar';

// caminaapp.com/descargar: el link del QR de los carteles, stickers y volantes, y de la bio de Instagram (/app).
// Un solo link para todos: en iPhone manda a la App Store y en Android a Google Play. En computadora (o si
// todavía no hay link de una tienda) muestra los dos botones. Los links salen de NEXT_PUBLIC_IOS_INSTALL_URL y
// NEXT_PUBLIC_ANDROID_INSTALL_URL, así que al salir la app solo se cambian esas variables y los QR impresos siguen sirviendo.
// Dentro de Instagram, Facebook o TikTok el link https de la tienda no abre: se abre la tienda con su esquema
// directo y, si el visor lo bloquea, se muestra un aviso con flecha a los 3 puntos y botones para salir al navegador.
export default function DescargarPage() {
  const [os, setOs] = useState<'ios' | 'android' | 'other' | null>(null);
  const [interno, setInterno] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    const detected = /iphone|ipad|ipod/i.test(ua) ? 'ios' : /android/i.test(ua) ? 'android' : 'other';
    const target = detected === 'ios' ? IOS_INSTALL_URL : detected === 'android' ? ANDROID_INSTALL_URL : '';
    if (target && detected !== 'other' && esNavegadorInterno(ua)) {
      window.location.href = linkTiendaInterno(detected, target);
      const t = setTimeout(() => {
        setInterno(true);
        setOs(detected);
      }, 1500);
      return () => clearTimeout(t);
    }
    if (target) {
      window.location.replace(target);
      return;
    }
    const t = setTimeout(() => setOs(detected), 0);
    return () => clearTimeout(t);
  }, []);

  if (interno && (os === 'ios' || os === 'android')) return <VistaInterna os={os} />;

  if (os === 'other') return <EnCompu />;

  const btn = 'rounded-xl py-3.5 px-8 font-bold text-[15px] block w-full max-w-[300px] mx-auto';

  return (
    <div className="min-h-screen bg-auth-bg biz biz-auth flex flex-col items-center justify-center px-6 text-center">
      <Encabezado />
      {os === null ? (
        <p className="text-auth-muted text-[13px]">Abriendo la tienda…</p>
      ) : (
        <div className="flex flex-col gap-3 w-full items-center">
          {IOS_INSTALL_URL ? (
            <StoreLink href={IOS_INSTALL_URL} className={`${btn} bg-mint text-mint-dark`}>
              Descargar en App Store
            </StoreLink>
          ) : (
            <p className="text-white font-semibold text-[15px]">App Store</p>
          )}
          {ANDROID_INSTALL_URL && os !== 'ios' ? (
            <StoreLink href={ANDROID_INSTALL_URL} className={`${btn} bg-white/10 text-white border border-white/20`}>
              Descargar en Google Play
            </StoreLink>
          ) : null}
        </div>
      )}
    </div>
  );
}

function Encabezado() {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/camina-logo.png" alt="Camina" width={84} height={84} className="rounded-full mb-5" />
      <p className="text-white font-bold text-[22px] mb-2">Descarga Camina</p>
      <p className="text-auth-muted text-[14px] mb-7 max-w-[320px] leading-5">
        Sal a caminar, suma Puntos con tus pasos y recibe premios en locales de tu ciudad.
      </p>
    </>
  );
}

// Lo que se ve dentro de Instagram (o Facebook, TikTok) cuando el visor no dejó abrir la tienda sola.
function VistaInterna({ os }: { os: 'ios' | 'android' }) {
  const [copiado, setCopiado] = useState(false);
  const tienda = os === 'ios' ? IOS_INSTALL_URL : ANDROID_INSTALL_URL;
  const nombreTienda = os === 'ios' ? 'App Store' : 'Google Play';
  const navegador = os === 'ios' ? 'Safari' : 'Chrome';

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(PAGINA);
      setCopiado(true);
    } catch {
      window.prompt(`Copia este link y pégalo en ${navegador}`, PAGINA);
    }
  };

  const btn = 'rounded-xl py-3.5 px-6 font-bold text-[15px] flex items-center justify-center gap-2 w-full max-w-[300px] mx-auto';

  return (
    <div className="min-h-screen bg-auth-bg biz biz-auth flex flex-col items-center justify-center px-6 pt-28 pb-10 text-center">
      <div aria-hidden className="fixed top-2 right-3 flex flex-col items-end pointer-events-none z-50">
        <ArrowUpRight className="text-mint animate-bounce" size={56} strokeWidth={2.5} />
      </div>
      <div className="fixed top-16 right-3 left-3 z-40 rounded-2xl bg-white text-[#111318] px-4 py-3 text-left shadow-xl">
        <p className="font-bold text-[15px]">Toca los 3 puntos de arriba</p>
        <p className="text-[14px] leading-5 mt-0.5">y elige «Abrir en el navegador». Desde ahí se abre {nombreTienda}.</p>
      </div>

      <Encabezado />
      <div className="flex flex-col gap-3 w-full items-center">
        <a href={linkTiendaInterno(os, tienda)} className={`${btn} bg-mint text-mint-dark`} data-medir={`descargar_interno_${os}`}>
          Abrir {nombreTienda}
        </a>
        <a href={linkNavegadorExterno(os, PAGINA)} className={`${btn} bg-white/10 text-white border border-white/20`}>
          <ExternalLink size={18} />
          Abrir en {navegador}
        </a>
        <button type="button" onClick={copiar} className={`${btn} text-auth-muted font-semibold`}>
          <Copy size={16} />
          {copiado ? 'Link copiado' : 'Copiar link'}
        </button>
      </div>
    </div>
  );
}
