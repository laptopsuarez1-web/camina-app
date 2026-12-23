import { FICHAS, type Local } from '@/components/home/data';
import respaldo from './locales-respaldo.json';

// Locales y premios de la web, leídos de la base (los mismos que ve la gente en la app). La función locales_web() (migración 0176)
// entrega solo lo público: locales aprobados y sin pausa, con sus premios activos y con cupo. La página se rehace sola cada hora.
// Mientras la función no exista, o si la base no responde, se usa locales-respaldo.json (copia del 23 de diciembre de 2026).
const REFRESCO = 3600;

type Fila = {
  id: string;
  name: string;
  category: string | null;
  address: string | null;
  logo_url: string | null;
  cover_url: string | null;
  lat: number | null;
  lng: number | null;
  benefits: {
    name: string;
    type: string;
    discount_detail: string | null;
    discount_percent: number | null;
    cost_points: number;
    image_url: string | null;
    combo_items: string | null;
    with_purchase: string | null;
  }[];
};

const EMOJI = /[\p{Extended_Pictographic}\uFE0F\u200D]/gu;
const limpio = (s: string) => s.replace(EMOJI, '').replace(/\s+/g, ' ').trim();
const clave = (s: string) => limpio(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

// "MÜSH JUGO" -> "Müsh jugo", "CAPRICHO" -> "Capricho". Lo que ya está escrito normal no se toca.
function sinGritar(s: string, titulo = false) {
  const t = limpio(s);
  if (t.length < 5 || t !== t.toUpperCase()) return t;
  const b = t.toLowerCase();
  return titulo ? b.replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase()) : b.charAt(0).toUpperCase() + b.slice(1);
}

function detalle(p: Fila['benefits'][number]): string {
  const con = p.with_purchase ? ` ${limpio(p.with_purchase)}` : '';
  if (p.type === 'gratis') return `Gratis${con}`;
  if (p.discount_percent) return `${p.discount_percent}% de descuento${con}`;
  const d = limpio(p.discount_detail ?? '');
  // Algunos locales escriben solo el monto: "2 bs", "1", "20bs de descuento".
  const bs = /^(\d+)\s*(bs\.?)?(\s*de descuento)?$/i.exec(d);
  return (bs ? `Bs ${bs[1]} de descuento` : d || 'Descuento') + con;
}

// Sucursales: nombre corto para la web.
const ALIAS: Record<string, string> = { kavaecocoffeesucursalsenac: 'Káva Eco Coffee (Senac)', bloomcoffeandfresh: 'Bloom Coffee and Fresh' };

function armar(filas: Fila[]): Local[] {
  const fichas = new Map(FICHAS.map((f) => [clave(f[0]), f]));
  return filas.map((f): Local => {
    const k = clave(f.name);
    const ficha = fichas.get(k);
    return {
      id: f.id,
      nombre: ALIAS[k] ?? ficha?.[0] ?? sinGritar(f.name, true),
      categoria: ficha?.[1] ?? limpio(f.category ?? '').replace(' & ', ' y '),
      direccion: ficha?.[2] ?? limpio(f.address ?? '').replace(/,\s*Tarija$/i, ''),
      logo: f.logo_url ?? undefined,
      portada: f.cover_url ?? undefined,
      lugar: f.lat != null && f.lng != null ? [f.lng, f.lat] : undefined,
      premios: f.benefits.map((p) => ({
        nombre: sinGritar(p.name),
        detalle: [p.combo_items ? limpio(p.combo_items).replace(/[.!]+$/, '') : '', detalle(p)].filter(Boolean).join('. '),
        puntos: p.cost_points,
        gratis: p.type === 'gratis',
        img: p.image_url ?? undefined,
      })),
    };
  });
}

export async function localesPublicos(): Promise<Local[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  try {
    const r = await fetch(`${url}/rest/v1/rpc/locales_web`, {
      headers: { apikey: key ?? '', Authorization: `Bearer ${key}` },
      next: { revalidate: REFRESCO },
      signal: AbortSignal.timeout(8000),
    });
    const filas = r.ok ? ((await r.json()) as Fila[]) : [];
    return armar(Array.isArray(filas) && filas.length ? filas : (respaldo as Fila[]));
  } catch {
    return armar(respaldo as Fila[]);
  }
}
