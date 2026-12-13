import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Te invitaron a Camina | Camina',
  description: 'Camina, gana Puntos y canjéalos por premios en comercios de tu ciudad.',
  robots: { index: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
