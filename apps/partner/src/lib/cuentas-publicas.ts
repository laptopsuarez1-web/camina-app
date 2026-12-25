// Cuántas personas tiene Camina, para la web. La función cuentas_web() (migración 0179) devuelve solo ese número:
// todas las cuentas menos las de prueba y las semilla. Ningún dato de nadie. La página se rehace sola cada 10 minutos.
// Si la base no responde, se muestra RESPALDO (cuentas al 25 de diciembre de 2026).
const REFRESCO = 600;
const RESPALDO = 811;

export async function cuentasPublicas(): Promise<number> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  try {
    const r = await fetch(`${url}/rest/v1/rpc/cuentas_web`, {
      headers: { apikey: key ?? '', Authorization: `Bearer ${key}` },
      next: { revalidate: REFRESCO },
      signal: AbortSignal.timeout(8000),
    });
    const n = r.ok ? Number(await r.json()) : NaN;
    return Number.isInteger(n) && n >= RESPALDO ? n : RESPALDO;
  } catch {
    return RESPALDO;
  }
}

// 811 -> "811", 1234 -> "1.234", como el resto de la web.
export const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
