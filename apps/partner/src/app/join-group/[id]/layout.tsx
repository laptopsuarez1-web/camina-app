import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Te invitaron a un grupo | Camina',
  description: 'Únete al grupo en Camina y caminen juntos para ganar Puntos.',
  robots: { index: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
