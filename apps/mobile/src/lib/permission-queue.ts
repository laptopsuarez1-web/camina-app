// Los permisos del sistema se piden de a uno. En Android, si se pide uno mientras otro sigue abierto, Expo corta el segundo
// con «Another permissions request is in progress» y ese aviso nunca aparece: así se perdía el de notificaciones al entrar
// por primera vez (se pedía junto con los pasos). Toda petición de permiso pasa por aquí y espera su turno.
//
// Ojo: si una petición anterior nunca termina (Health Connect a veces no devuelve nada si se cierra su ventana), las de atrás
// quedaban esperando para siempre y el botón «Contar con mi teléfono» no hacía nada. Por eso la espera tiene tope.
const MAX_WAIT_MS = 6000;
let tail: Promise<unknown> = Promise.resolve();

export function oneAtATime<T>(ask: () => Promise<T>): Promise<T> {
  const turn = new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, MAX_WAIT_MS);
    tail.then(
      () => { clearTimeout(timer); resolve(); },
      () => { clearTimeout(timer); resolve(); },
    );
  });
  const run = turn.then(ask);
  tail = run.catch(() => undefined);
  return run;
}
