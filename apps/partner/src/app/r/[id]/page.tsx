import type { Metadata } from 'next';
import { OpenInApp } from '@/components/OpenInApp';

// Lo que se ve al compartir la invitación por WhatsApp o redes.
const TITULO = 'Te invitaron a Camina';
const DESC = 'Camina cuenta tus pasos y los convierte en Puntos para canjear premios en comercios de Bolivia. Gratis.';
export const metadata: Metadata = {
  title: TITULO,
  description: DESC,
  robots: { index: false },
  openGraph: { title: TITULO, description: DESC, locale: 'es_BO', type: 'website', images: [{ url: '/web/og.jpg', width: 1200, height: 630, alt: 'Camina: camina, suma Puntos y gana premios' }] },
  twitter: { card: 'summary_large_image', title: TITULO, description: DESC, images: ['/web/og.jpg'] },
};

export default async function ReferralPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <OpenInApp
      path="r"
      id={id}
      title="Te invitaron a Camina"
      text="Camina, gana Puntos y canjéalos por premios en comercios de tu ciudad."
    />
  );
}
