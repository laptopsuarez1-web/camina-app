// Los permisos del sistema se piden de a uno. En Android, si se pide uno mientras otro sigue abierto, Expo corta el segundo
// con «Another permissions request is in progress» y ese aviso nunca aparece: así se perdía el de notificaciones al entrar
// por primera vez (se pedía junto con los pasos). Toda petición de permiso pasa por aquí y espera su turno.
let tail: Promise<unknown> = Promise.resolve();

export function oneAtATime<T>(ask: () => Promise<T>): Promise<T> {
  const run = tail.then(ask, ask);
  tail = run.catch(() => undefined);
  return run;
}
