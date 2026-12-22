import Image from 'next/image';
import Nav from '@/components/home/Nav';
import Shell from '@/components/home/Shell';
import Tiendas from '@/components/home/Tiendas';
import { Title } from '@/components/home/ui';

const LINKS = [
  ['Cómo funciona', '/#como-funciona'],
  ['Premios', '/#premios'],
  ['Comunidad', '/#comunidad'],
  ['Ruta del mes', '/#ruta'],
] as const;

// /descargar abierto desde una computadora: el QR para seguir en el celular y los botones de las tiendas.
export default function EnCompu() {
  return (
    <Shell>
      <Nav links={[...LINKS]} />
      <main id="contenido" className="hm-main">
        <section className="hm-dark w-sola" data-theme="dark">
          <div className="w-sola-fondo">
            <Image src="/web/v3/relieve.webp" alt="" fill sizes="100vw" />
          </div>
          <div className="hm-wrap">
            <Title as="h1" text="Lleva Camina en tu celular." />
            <p className="hm-lead">Apunta la cámara al código y se abre la tienda de tu teléfono. Es gratis, para iPhone y Android.</p>
            <div className="w-sola-qr">
              <Image src="/marca/qr-descargar.svg" alt="Código QR para descargar Camina" width={200} height={200} unoptimized />
              <Tiendas lugar="descargar" />
            </div>
          </div>
        </section>
      </main>
    </Shell>
  );
}
