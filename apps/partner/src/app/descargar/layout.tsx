import type { Metadata } from 'next';

const TITULO = 'Descarga Camina';
const DESC = 'Camina cuenta tus pasos y los convierte en Puntos para canjear premios en comercios de Bolivia. Gratis para iPhone y Android.';
export const metadata: Metadata = {
  title: TITULO,
  description: DESC,
  alternates: { canonical: '/descargar' },
  openGraph: { title: TITULO, description: DESC, locale: 'es_BO', type: 'website', images: [{ url: '/web/og.jpg', width: 1200, height: 630, alt: 'Camina: camina, suma Puntos y gana premios' }] },
  twitter: { card: 'summary_large_image', title: TITULO, description: DESC, images: ['/web/og.jpg'] },
};

export default function DescargarLayout({ children }: { children: React.ReactNode }) {
  return children;
}
