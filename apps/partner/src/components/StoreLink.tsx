'use client';

import { useState, type ReactNode } from 'react';
import { esNavegadorInterno, linkTiendaInterno, sistema } from '@/lib/in-app';

// Botón de tienda. En un navegador interno (Instagram, Facebook...) el link https de la App Store no abre:
// se usa el esquema directo de la tienda y, si no pasa nada, se explica cómo abrirlo en Safari/Chrome.
export default function StoreLink({ href, className, children, medir }: { href: string; className?: string; children: ReactNode; medir?: string }) {
  const [ayuda, setAyuda] = useState(false);
  const onClick = (e: React.MouseEvent) => {
    const os = sistema();
    if (!esNavegadorInterno() || os === 'other') return;
    e.preventDefault();
    window.location.href = linkTiendaInterno(os, href);
    setTimeout(() => {
      if (document.visibilityState === 'visible') setAyuda(true);
    }, 1500);
  };
  return (
    <>
      <a href={href} className={className} data-medir={medir} onClick={onClick}>
        {children}
      </a>
      {ayuda && <AyudaInterno href={href} onClose={() => setAyuda(false)} />}
    </>
  );
}

export function AyudaInterno({ href, onClose }: { href: string; onClose?: () => void }) {
  const [copiado, setCopiado] = useState(false);
  const os = sistema();
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(href);
      setCopiado(true);
    } catch {
      window.prompt('Copia este link y pégalo en Safari o Chrome', href);
    }
  };
  return (
    <div role="dialog" aria-label="Abrir en el navegador" style={{ position: 'fixed', left: 12, right: 12, bottom: 12, zIndex: 200, background: '#fff', color: '#111318', borderRadius: 18, padding: '16px 16px 14px', boxShadow: '0 12px 40px rgba(0,0,0,.35)', textAlign: 'left', fontSize: 14.5, lineHeight: 1.4 }}>
      <p style={{ margin: 0, fontWeight: 700 }}>Ábrelo en tu navegador</p>
      <p style={{ margin: '6px 0 12px' }}>
        {os === 'ios' ? 'Toca los tres puntos (⋯) arriba a la derecha y elige «Abrir en Safari». ' : 'Toca los tres puntos (⋮) arriba a la derecha y elige «Abrir en Chrome». '}
        O copia el link de la tienda.
      </p>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" onClick={copiar} style={{ flex: 1, padding: '11px 0', borderRadius: 12, border: 0, background: '#200A52', color: '#fff', fontWeight: 700 }}>
          {copiado ? 'Link copiado' : 'Copiar link de la tienda'}
        </button>
        {onClose && (
          <button type="button" onClick={onClose} style={{ padding: '11px 16px', borderRadius: 12, border: '1px solid #ddd', background: '#fff', fontWeight: 600 }}>
            Cerrar
          </button>
        )}
      </div>
    </div>
  );
}
