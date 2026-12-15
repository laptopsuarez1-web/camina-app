// Una llamada al teléfono (Health Connect, permisos) que nunca contesta no puede dejar la pantalla trabada:
// pasado el tope se sigue con `fallback` y lo que llegue tarde se ignora.
export const TIMED_OUT = Symbol('timed-out');

export function withTimeout<T, F = typeof TIMED_OUT>(work: Promise<T>, ms: number, fallback?: F): Promise<T | F> {
  const fb = (arguments.length >= 3 ? fallback : TIMED_OUT) as F;
  return new Promise<T | F>((resolve, reject) => {
    const timer = setTimeout(() => resolve(fb), ms);
    work.then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); },
    );
  });
}
