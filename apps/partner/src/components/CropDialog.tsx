'use client';

import { useEffect, useRef, useState } from 'react';

// Ventana para acomodar la foto antes de subirla: se arrastra para moverla y la barra (o la rueda) acerca o aleja.
// Se puede alejar hasta ver la foto ENTERA (afiches, flyers verticales): lo que sobra se rellena con la misma foto difuminada.
// Devuelve la foto ya acomodada al marco; si no se confirma, no se sube nada.
export function CropDialog({
  file,
  aspect,
  round,
  max,
  title,
  guide,
  onCancel,
  onDone,
}: {
  file: File;
  aspect: number; // ancho / alto
  round?: boolean;
  max: number; // lado mayor final en px
  title: string;
  guide?: number; // proporción de la franja que se ve en la lista de la app (se marca sobre la foto)
  onCancel: () => void;
  onDone: (cropped: File) => void;
}) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [zoomSel, setZoom] = useState<number | null>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 }); // desplazamiento del centro de la foto respecto al marco (px de pantalla)
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const dedos = useRef(new Map<number, { x: number; y: number }>()); // dedos tocando el marco (para el pellizco)
  const pinch = useRef<{ dist: number; zoom: number; x: number; y: number } | null>(null);
  const [vw, setVw] = useState(300);

  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Ancho real disponible dentro de la ventana, para que el marco nunca se salga.
    const w = box.current ? box.current.clientWidth - 40 : undefined;
    setVw(Math.min(380, w ?? window.innerWidth - 72));
  }, []);

  useEffect(() => {
    let viva = true;
    const url = URL.createObjectURL(file);
    const i = new window.Image();
    i.onload = () => viva && setImg(i);
    i.onerror = () => viva && setFailed(true);
    i.src = url;
    return () => {
      viva = false;
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const fw = round || aspect <= 1 ? Math.min(vw, 300) : vw;
  const fh = fw / aspect;
  const base = img ? Math.max(fw / img.naturalWidth, fh / img.naturalHeight) : 1;
  // Zoom mínimo = la foto entera dentro del marco.
  const entera = img ? Math.min(fw / img.naturalWidth, fh / img.naturalHeight) / base : 1;
  // Si la foto es muy distinta al marco (un afiche vertical), arranca entera para que no se corte nada.
  const muyDistinta = img ? img.naturalWidth / img.naturalHeight < aspect * 0.8 || img.naturalWidth / img.naturalHeight > aspect * 1.25 : false;
  const zoom = Math.min(5, Math.max(entera, zoomSel ?? (muyDistinta ? entera : 1)));
  const s = base * zoom;
  const dw = img ? img.naturalWidth * s : 0;
  const dh = img ? img.naturalHeight * s : 0;
  const limX = Math.max(0, (dw - fw) / 2);
  const limY = Math.max(0, (dh - fh) / 2);
  const x = Math.min(limX, Math.max(-limX, pos.x));
  const y = Math.min(limY, Math.max(-limY, pos.y));

  function soltar(id: number) {
    dedos.current.delete(id);
    pinch.current = null;
    drag.current = null;
    // Si queda un dedo, sigue moviendo desde donde está (sin saltos).
    const resto = [...dedos.current.values()][0];
    if (resto) drag.current = { px: resto.x, py: resto.y, x, y };
  }

  function confirm() {
    if (!img) return;
    // Píxeles de la foto final por cada píxel de pantalla del marco (sin agrandar la foto más de lo que es).
    const o = Math.min(max / Math.max(fw, fh), 1 / s);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(fw * o));
    canvas.height = Math.max(1, Math.round(fh * o));
    const ctx = canvas.getContext('2d')!;
    const dx = ((fw - dw) / 2 + x) * o;
    const dy = ((fh - dh) / 2 + y) * o;
    const png = file.type === 'image/png';
    if (dw < fw - 0.5 || dh < fh - 0.5) {
      // Relleno: la misma foto, grande y difuminada (se achica a muy poco y se estira: queda borrosa en cualquier navegador).
      const chica = document.createElement('canvas');
      chica.width = 24;
      chica.height = Math.max(1, Math.round((24 * fh) / fw));
      const c2 = chica.getContext('2d')!;
      const k = Math.max(chica.width / img.naturalWidth, chica.height / img.naturalHeight);
      c2.drawImage(img, (chica.width - img.naturalWidth * k) / 2, (chica.height - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(chica, 0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, dx, dy, dw * o, dh * o);
    canvas.toBlob(
      (blob) => {
        if (!blob) return onDone(file);
        const name = file.name.replace(/\.[^.]+$/, '') + (png && dw >= fw - 0.5 && dh >= fh - 0.5 ? '.png' : '.jpg');
        onDone(new File([blob], name, { type: blob.type }));
      },
      png && dw >= fw - 0.5 && dh >= fh - 0.5 ? 'image/png' : 'image/jpeg',
      0.82
    );
  }

  return (
    <div className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div ref={box} className="bg-white rounded-2xl p-5 w-full max-w-[420px] shadow-xl">
        <h3 className="text-[16px] font-bold">{title}</h3>
        <p className="text-[12.5px] text-muted mt-0.5 mb-3">Arrastra la foto con el dedo para moverla. Con dos dedos (pellizco) o con la barra la acercas o la alejas.</p>
        {failed ? (
          <p className="text-warn text-[13px] py-6 text-center">No pudimos abrir esa foto. Elige otra.</p>
        ) : (
          <div
            className="relative mx-auto overflow-hidden bg-black touch-none select-none cursor-grab active:cursor-grabbing"
            style={{ width: fw, height: fh, borderRadius: round ? '9999px' : 12 }}
            onPointerDown={(e) => {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
              if (dedos.current.size === 2) {
                const [a, b] = [...dedos.current.values()];
                pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom, x, y };
                drag.current = null;
              } else {
                drag.current = { px: e.clientX, py: e.clientY, x, y };
              }
            }}
            onPointerMove={(e) => {
              if (dedos.current.has(e.pointerId)) dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
              const p = pinch.current;
              if (p && dedos.current.size >= 2) {
                // Pellizco: acerca o aleja según cuánto se separan los dedos; la foto se queda centrada en lo que se ve.
                const [a, b] = [...dedos.current.values()];
                const nz = Math.min(5, Math.max(entera, (p.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / p.dist));
                setZoom(nz);
                setPos({ x: (p.x * nz) / p.zoom, y: (p.y * nz) / p.zoom });
                return;
              }
              const d = drag.current;
              if (d) setPos({ x: d.x + e.clientX - d.px, y: d.y + e.clientY - d.py });
            }}
            onPointerUp={(e) => soltar(e.pointerId)}
            onPointerCancel={(e) => soltar(e.pointerId)}
            onWheel={(e) => setZoom(Math.min(5, Math.max(entera, zoom - e.deltaY / 400)))}
          >
            {img && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={img.src}
                alt=""
                draggable={false}
                style={{ position: 'absolute', width: fw, height: fh, left: 0, top: 0, maxWidth: 'none', objectFit: 'cover', filter: 'blur(14px) brightness(0.75)', transform: 'scale(1.15)' }}
              />
            )}
            {img && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={img.src}
                alt=""
                draggable={false}
                style={{ position: 'absolute', width: dw, height: dh, left: (fw - dw) / 2 + x, top: (fh - dh) / 2 + y, maxWidth: 'none' }}
              />
            )}
            {guide && guide > aspect && (
              <div
                className="absolute left-0 right-0 pointer-events-none border-y-2 border-dashed border-white/90"
                style={{ top: (fh - fw / guide) / 2, height: fw / guide, boxShadow: '0 0 0 9999px rgba(0,0,0,.45)' }}
              />
            )}
          </div>
        )}
        {guide && guide > aspect && !failed && (
          <p className="text-[11.5px] text-muted mt-2 text-center">Lo que queda entre las líneas es lo que se ve en la lista de la app. La ficha muestra la foto completa.</p>
        )}
        <input
          type="range"
          min={entera}
          max={5}
          step={0.01}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          aria-label="Acercar"
          className="w-full mt-4 accent-[#1F7A66]"
        />
        {img && entera < 0.98 && (
          <button type="button" onClick={() => { setZoom(zoom <= entera + 0.01 ? 1 : entera); setPos({ x: 0, y: 0 }); }} className="mt-2 text-[12.5px] font-semibold text-[#1F7A66] underline">
            {zoom <= entera + 0.01 ? 'Llenar el marco' : 'Ver la foto entera'}
          </button>
        )}
        <div className="flex gap-2 mt-4">
          <button type="button" onClick={onCancel} className="flex-1 rounded-xl border border-line py-2.5 text-[14px] font-semibold">
            Cancelar
          </button>
          <button type="button" onClick={confirm} disabled={!img} className="flex-1 rounded-xl bg-[#1F7A66] text-white py-2.5 text-[14px] font-semibold disabled:opacity-50">
            Usar foto
          </button>
        </div>
      </div>
    </div>
  );
}
