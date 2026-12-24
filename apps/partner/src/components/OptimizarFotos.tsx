'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { shrinkStored } from '@/lib/logo';

// Achica las fotos ya subidas que pesan mucho, sin cambiar sus links: baja el consumo de datos de Supabase.
// Descarga cada foto pesada, guarda una copia del original en `_originales/`, la achica y la vuelve a subir en el mismo
// lugar con caché de 1 año. Sin copia del original, no se toca.
const ORIGINALES = '_originales';
const BUCKETS: { name: string; max: number }[] = [
  { name: 'business-logos', max: 1080 },
  { name: 'benefit-images', max: 1000 },
];

type Obj = { bucket: string; max: number; path: string; size: number };

// El logo se ve chico (pines del mapa, listas): con 480 px sobra. Las demás fotos se ven a lo ancho de la pantalla.
function medida(o: Obj): { max: number; umbral: number } {
  return /(^|\/)logo\.[a-z]+$/i.test(o.path) ? { max: 480, umbral: 60_000 } : { max: o.max, umbral: 150_000 };
}

async function listar(bucket: string, max: number, prefix = ''): Promise<Obj[]> {
  const out: Obj[] = [];
  const { data } = await supabase.storage.from(bucket).list(prefix, { limit: 1000 });
  for (const it of data ?? []) {
    const path = prefix ? `${prefix}/${it.name}` : it.name;
    if (path === ORIGINALES) continue;
    if (!it.id) out.push(...(await listar(bucket, max, path)));
    else out.push({ bucket, max, path, size: Number((it.metadata as { size?: number } | null)?.size ?? 0) });
  }
  return out;
}

export function OptimizarFotos() {
  const [estado, setEstado] = useState<string | null>(null);
  const [corriendo, setCorriendo] = useState(false);

  async function correr() {
    setCorriendo(true);
    setEstado('Buscando fotos pesadas…');
    let antes = 0;
    let despues = 0;
    let hechas = 0;
    let fallidas = 0;
    try {
      const todas = (await Promise.all(BUCKETS.map((b) => listar(b.name, b.max)))).flat();
      const pesadas = todas.filter((o) => o.size > medida(o).umbral && /\.(jpe?g|png|webp)$/i.test(o.path));
      for (let i = 0; i < pesadas.length; i++) {
        const o = pesadas[i];
        setEstado(`Achicando ${i + 1} de ${pesadas.length}…`);
        try {
          const url = supabase.storage.from(o.bucket).getPublicUrl(o.path).data.publicUrl + `?x=${Date.now()}`;
          const res = await fetch(url);
          if (!res.ok) throw new Error('descarga');
          const nuevo = await shrinkStored(await res.blob(), medida(o).max);
          if (nuevo.size >= o.size * 0.8) continue; // casi no mejora: se deja como está
          const copia = await supabase.storage.from(o.bucket).copy(o.path, `${ORIGINALES}/${Date.now()}/${o.path}`);
          if (copia.error) { fallidas++; continue; }
          const { error } = await supabase.storage
            .from(o.bucket)
            .upload(o.path, nuevo, { upsert: true, contentType: nuevo.type, cacheControl: '31536000' });
          if (error) { fallidas++; continue; }
          antes += o.size;
          despues += nuevo.size;
          hechas++;
        } catch {
          fallidas++; // una foto que falla no frena a las demás
        }
      }
      const aviso = fallidas ? ` ${fallidas} no se pudieron achicar y quedaron como estaban.` : '';
      setEstado(
        (hechas === 0
          ? 'Listo: no había fotos pesadas que achicar.'
          : `Listo: ${hechas} fotos achicadas, de ${(antes / 1048576).toFixed(1)} MB a ${(despues / 1048576).toFixed(1)} MB.`) + aviso
      );
    } catch {
      setEstado('No se pudo terminar. Prueba de nuevo.');
    }
    setCorriendo(false);
  }

  return (
    <div className="bg-card border border-line rounded-2xl px-4 py-3 mb-5">
      <p className="font-bold text-[13.5px] text-text">Optimizar fotos</p>
      <p className="text-muted text-[12px]">
        Achica las fotos viejas que pesan mucho (logos, portadas, galerías y premios). Los links no cambian y se guarda una copia de cada original. Ahorra datos.
      </p>
      <div className="flex items-center gap-3 mt-2">
        <button onClick={correr} disabled={corriendo} className="rounded-[8px] px-2.5 py-1.5 text-[11.5px] font-bold bg-purple-light text-muted disabled:opacity-50">
          {corriendo ? 'Trabajando…' : 'Optimizar fotos'}
        </button>
        {estado && <span className="text-[12px] text-text">{estado}</span>}
      </div>
    </div>
  );
}
