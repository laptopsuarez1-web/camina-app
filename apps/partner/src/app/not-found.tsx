import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import Nav from '@/components/home/Nav';
import Shell from '@/components/home/Shell';
import { Title } from '@/components/home/ui';

export const metadata: Metadata = { title: 'Página no encontrada | Camina', robots: { index: false } };

const LINKS = [
  ['Cómo funciona', '/#como-funciona'],
  ['Premios', '/#premios'],
  ['Comunidad', '/#comunidad'],
  ['Ruta del mes', '/#ruta'],
] as const;

export default function NotFound() {
  return (
    <Shell>
      <Nav links={[...LINKS]} />
      <main id="contenido" className="hm-main">
        <section className="hm-dark w-sola w-cierre" data-theme="dark">
          <div className="hm-wrap">
            <div>
              <Title as="h1" text="Por aquí no hay camino." />
              <p className="hm-lead">Esta página no existe o cambió de lugar. Vuelve al inicio y sigue desde ahí.</p>
              <div className="hm-cta">
                <Link className="hm-btn" href="/">
                  Ir al inicio
                </Link>
                <Link className="hm-btn hm-btn-ghost" href="/comercios">
                  Soy un comercio
                </Link>
              </div>
            </div>
            <Image className="w-cierre-baifo" src="/web/baifo/camina.webp" alt="Baifo, la cabrita de Camina" width={284} height={420} sizes="(max-width: 900px) 40vw, 300px" />
          </div>
        </section>
      </main>
    </Shell>
  );
}
