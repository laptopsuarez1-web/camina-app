// Logos de los pines del mapa: se bajan de a poco y en orden de urgencia.
// En iPhone, `Image` de React Native carga todo por una sola fila de 4 lugares, y ahí también esperan las imágenes propias
// de la app cuando llegan por OTA (moneda, huellas). Pedir los logos de todos los locales de golpe, con mala señal, llenaba
// la fila y la moneda no aparecía. Por eso nunca van más de 2 a la vez.
const MAX_AT_ONCE = 2;

export function createLogoQueue(load: (url: string) => Promise<unknown>, max = MAX_AT_ONCE) {
  const ready = new Set<string>();
  const waiting: string[] = [];
  const jobs = new Map<string, { promise: Promise<void>; done: () => void }>();
  let active = 0;

  function next() {
    while (active < max && waiting.length) {
      const url = waiting.shift()!;
      active++;
      const finish = () => {
        active--;
        // Aunque diga que falló cuenta como listo: el pin igual lo intenta y, si no carga, queda el ícono de respaldo.
        ready.add(url);
        jobs.get(url)?.done();
        jobs.delete(url);
        next();
      };
      load(url).then(finish, finish);
    }
  }

  return {
    isReady: (url: string) => ready.has(url),
    // `urgent`: un pin que ya está en pantalla pasa adelante de la precarga.
    want(url: string, urgent = false): Promise<void> {
      if (ready.has(url)) return Promise.resolve();
      const job = jobs.get(url);
      if (job) {
        const i = waiting.indexOf(url);
        if (urgent && i > 0) { waiting.splice(i, 1); waiting.unshift(url); }
        return job.promise;
      }
      let done = () => {};
      const promise = new Promise<void>((r) => { done = r; });
      jobs.set(url, { promise, done });
      if (urgent) waiting.unshift(url); else waiting.push(url);
      next();
      return promise;
    },
  };
}
