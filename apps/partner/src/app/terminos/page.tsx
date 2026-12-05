import type { Metadata } from 'next';
import { LegalContent } from '@/components/LegalContent';

export const metadata: Metadata = {
  title: 'Términos y Privacidad — Camina',
  description: 'Términos de uso y política de privacidad de Camina: cómo funcionan los Puntos, los canjes y el cuidado de tus datos.',
  alternates: { canonical: '/terminos' },
};

export default function TerminosPage() {
  return <LegalContent />;
}
