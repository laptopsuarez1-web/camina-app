import type { Metadata } from 'next';

// Vista previa del link al compartirlo por WhatsApp o redes (también para caminaapp.com/app).
const TITULO = 'Camina — Cada paso cuenta';
const DESC = 'Sal a caminar, conoce tu ciudad y crea el hábito de moverte. Descarga Camina gratis para iPhone y Android y suma premios en locales de Tarija.';
const OG = [{ url: '/web/og.jpg', width: 1200, height: 630, alt: 'Camina: cada paso cuenta' }];

export const metadata: Metadata = {
  title: TITULO,
  description: DESC,
  openGraph: { title: TITULO, description: DESC, url: '/descargar', siteName: 'Camina', locale: 'es_BO', type: 'website', images: OG },
  twitter: { card: 'summary_large_image', title: TITULO, description: DESC, images: ['/web/og.jpg'] },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
