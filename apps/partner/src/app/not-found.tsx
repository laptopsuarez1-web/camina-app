import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Página no encontrada — Camina', robots: { index: false } };

export default function NotFound() {
  const btn = 'rounded-xl py-3.5 px-8 font-bold text-[15px] block w-full max-w-[300px] mx-auto';
  return (
    <div className="min-h-screen bg-auth-bg biz biz-auth flex flex-col items-center justify-center px-6 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/camina-logo.png" alt="Camina" width={84} height={84} className="rounded-full mb-5" />
      <p className="text-white font-bold text-[22px] mb-2">Esta página no existe</p>
      <p className="text-auth-muted text-[14px] mb-7 max-w-[320px] leading-5">Puede que el link esté incompleto o que la página ya no esté.</p>
      <div className="flex flex-col gap-3 w-full items-center">
        <Link href="/" className={`${btn} bg-mint text-mint-dark`}>Ir al inicio</Link>
        <Link href="/comercios" className={`${btn} bg-white/10 text-white border border-white/20`}>Camina para comercios</Link>
      </div>
    </div>
  );
}
