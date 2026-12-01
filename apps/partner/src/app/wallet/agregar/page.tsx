import type { Metadata } from 'next';
import { AddPass } from './AddPass';

export const metadata: Metadata = {
  title: 'Tu tarjeta Camina',
  robots: { index: false, follow: false },
};

// caminaapp.com/wallet/agregar?s=<serie>&t=<clave>: la app de Camina abre esta página para guardar la tarjeta en Apple Wallet.
// La página baja el pase desde caminaapp.com/wallet/pase/... (que lo pide a la función de Supabase), así la persona
// solo ve la dirección de Camina y el iPhone muestra su hoja "Agregar a Wallet".
export default async function AgregarTarjetaPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
  return <AddPass serial={one(q.s)} token={one(q.t)} />;
}
