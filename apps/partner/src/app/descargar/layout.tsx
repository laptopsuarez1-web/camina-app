import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Descarga Camina',
  description: 'Sal a caminar con Camina: suma Puntos con tus pasos y recibe premios en locales de tu ciudad.',
  };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
