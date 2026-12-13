import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Descarga Camina',
  description: 'Camina, junta Puntos y canjéalos por descuentos y premios en locales de tu ciudad.',
  };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
