import type { Metadata } from 'next';

// Vista previa del link cuando se manda por WhatsApp o redes: imagen y texto propios de la invitación.
const TITULO = 'Te invitaron a caminar';
const DESC = 'Sal, muévete y conoce tu ciudad con tus amigos. Cada paso suma Puntos.';
const IMAGEN = '/web/og-invita.jpg';

export const metadata: Metadata = {
  title: `${TITULO} | Camina`,
  description: DESC,
  robots: { index: false },
  openGraph: { title: TITULO, description: DESC, siteName: 'Camina', locale: 'es_BO', type: 'website', images: [{ url: IMAGEN, width: 1200, height: 630, alt: 'Te invitaron a caminar en Camina' }] },
  twitter: { card: 'summary_large_image', title: TITULO, description: DESC, images: [IMAGEN] },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
