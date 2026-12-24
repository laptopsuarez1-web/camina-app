// En iPhone, `Image.prefetch` de expo-image SIEMPRE vuelve a bajar la foto, aunque ya esté guardada en el teléfono.
// Precargar en cada apertura gastaba varios MB de datos móviles cada vez. Acá se baja solo lo que falta.
export function createPrefetcher(isCached: (url: string) => Promise<boolean>, load: (urls: string[]) => Promise<boolean>) {
  // Lo que ya se está revisando o bajando: dos pantallas que piden la misma foto a la vez no la bajan dos veces.
  const busy = new Set<string>();

  return async function prefetch(urls: Iterable<string | null | undefined>): Promise<void> {
    const mine = [...new Set(urls)].filter((u): u is string => !!u && !busy.has(u));
    if (!mine.length) return;
    mine.forEach((u) => busy.add(u));
    try {
      const cached = await Promise.all(mine.map((u) => isCached(u).catch(() => false)));
      const missing = mine.filter((_, i) => !cached[i]);
      if (missing.length) await load(missing);
    } catch {
      // Precargar es opcional: si falla, la foto se baja cuando se muestre.
    } finally {
      mine.forEach((u) => busy.delete(u));
    }
  };
}
