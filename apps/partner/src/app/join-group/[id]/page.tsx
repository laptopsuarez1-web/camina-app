import type { Metadata } from 'next';
import { OpenInApp } from '@/components/OpenInApp';

const TITULO = 'Te invitaron a un grupo en Camina';
const DESC = 'Únete al grupo y caminen juntos para ganar Puntos. Camina es gratis.';
export const metadata: Metadata = {
  title: TITULO,
  description: DESC,
  robots: { index: false },
  openGraph: { title: TITULO, description: DESC, locale: 'es_BO', type: 'website', images: [{ url: '/web/og.jpg', width: 1200, height: 630, alt: 'Camina: camina, suma Puntos y gana premios' }] },
  twitter: { card: 'summary_large_image', title: TITULO, description: DESC, images: ['/web/og.jpg'] },
};

export default async function JoinGroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <OpenInApp
      path="join-group"
      id={id}
      title="Te invitaron a un grupo"
      text="Únete al grupo en Camina y caminen juntos para ganar Puntos."
    />
  );
}
