'use client';

import { Download, Sparkles } from 'lucide-react';
import { ABRIR_GUIA } from '@/components/BienvenidaGuia';
import { DashboardShell, TopBar } from '@/components/DashboardShell';
import { GuiaContent } from '@/components/GuiaContent';

const MATERIAL = [
  { file: '/marca/afiche-aqui-se-canjea.pdf', t: 'Afiche "Aquí canjeas con Camina"', d: 'A4 para pegar en la vitrina o la caja.' },
  { file: '/marca/logo-solo-transparente.png', t: 'Logo (fondo transparente)', d: 'Para tus redes o tu carta.' },
  { file: '/marca/logo-con-nombre-transparente.png', t: 'Logo con nombre (transparente)', d: 'Para portadas y afiches.' },
  { file: '/marca/nombre-camina-transparente.png', t: 'Solo el nombre CAMINA (transparente)', d: 'Para encabezados.' },
  { file: '/marca/logo-solo-morado.png', t: 'Logo sobre morado', d: 'Listo para publicar en Instagram.' },
];

export default function GuiaPage() {
  return (
    <DashboardShell>
      <TopBar title="Guía y reglas" subtitle="Todo lo que necesitas para atender canjes sin dudas." />
      <div className="max-w-[820px]">
        <div className="flex flex-wrap gap-2 mb-6">
          <a
            href="/guia-camina-comercios.pdf"
            download
            className="biz-btn is-chico"
          >
            <Download size={15} /> Guía en PDF
          </a>
          <a
            href="/guia-registro-comercios.pdf"
            download
            className="biz-btn is-chico is-quieto"
          >
            <Download size={15} /> Guía de registro (PDF)
          </a>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(ABRIR_GUIA))}
            className="biz-btn is-chico is-quieto"
          >
            <Sparkles size={15} /> Ver la guía rápida
          </button>
        </div>

        <GuiaContent />

        <section id="material" className="mb-8">
          <h2 className="font-extrabold text-[18px] mb-1 text-text">Material para tu local</h2>
          <p className="text-muted text-[14.5px] mb-3.5">
            Avísale a tus clientes que en tu local se canjea con Camina. Imprime el afiche o usa el logo en tus redes.
          </p>
          <div className="flex flex-col gap-2">
            {MATERIAL.map((m) => (
              <a
                key={m.file}
                href={m.file}
                download
                className="flex items-center justify-between gap-3 bg-white border border-line rounded-xl px-3.5 py-3"
              >
                <span className="min-w-0">
                  <span className="block font-semibold text-[15px]">{m.t}</span>
                  <span className="block text-muted text-[14px]">{m.d}</span>
                </span>
                <Download size={16} color="var(--c-purple-text)" className="shrink-0" />
              </a>
            ))}
          </div>
          <div className="bg-bg border border-line rounded-xl p-4 mt-4">
            <p className="font-semibold text-[14.5px] mb-1">Texto listo para tu Instagram o WhatsApp</p>
            <p className="text-[14px] leading-[1.5] text-muted">
              &ldquo;¡Ya estamos en Camina! 🚶 Camina, junta Puntos y canjéalos por beneficios en nuestro local. Descarga
              la app en caminaapp.com y pídenos el código del local en la caja.&rdquo;
            </p>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
