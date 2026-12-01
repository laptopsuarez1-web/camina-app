// Contenido del pase de Camina para Apple Wallet (pass.json). Sin dependencias: se prueba con deno o node.
// Diseño limpio, como una tarjeta: pedido de Marcos (1 dic 2026) "sin QR, menos cargada, mejor letra".
//   - Arriba: logo de Camina con el nombre en la letra de la marca (imagen, no texto del iPhone).
//   - Franja (strip.ts, dibujada para cada persona con la letra de la app): aro de la meta con los pasos de hoy,
//     Puntos con la moneda y la fila de 10 monedas de premio. Así los números se ven como en el círculo de Inicio.
//   - Nada más adelante: próximo premio, meta y racha van atrás (con 4 campos en la fila el iPhone los cortaba).
//   - Sin código: Apple deja el mismo alto para todos los pases que no son de bancos; abajo queda el color de la tarjeta.
export const PASS_TYPE_ID = 'pass.bo.camina.app';
// App de Camina en el App Store (el pase muestra "Abrir Camina" y la abre en Tarjetas).
export const APP_STORE_ID = 6826526102;
export const SITE = 'https://caminaapp.com';
// Morado de la app (el oscuro del degradé de los encabezados). Debe coincidir con THEMES en supabase/scripts/wallet-assets.mjs.
export const COLORS = { background: 'rgb(28, 16, 48)', foreground: 'rgb(255, 255, 255)', label: 'rgb(98, 240, 182)' };

export type WalletSnapshot = {
  steps: number;
  daily_goal: number;
  stamps: number;
  goal: number;
  points: number;
  streak: number;
};

// 6842 -> "6.842" (igual que en la app, sin depender de Intl del servidor).
export function fmt(n: number) {
  return String(Math.max(0, Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function plural(n: number, uno: string, varios: string) {
  return n === 1 ? uno : varios;
}

// Texto de "Próximo premio": cuántos canjes faltan. Corto a propósito (cabe en la fila aun con 4 cifras de meta).
export function nextPrizeText(stamps: number, goal: number) {
  const left = Math.max(0, goal - stamps);
  if (left === 0) return 'Elige tu premio';
  return `en ${left} ${plural(left, 'canje', 'canjes')}`;
}

// Cuántas monedas doradas lleva la franja (0 a 10).
export function coinsOn(snap: Pick<WalletSnapshot, 'stamps' | 'goal'>) {
  const g = Math.max(snap.goal, 1);
  return Math.min(10, Math.max(0, Math.round((snap.stamps / g) * 10)));
}

export function buildPassJson(opts: {
  serial: string;
  authToken: string;
  webServiceURL: string;
  teamId: string;
  snapshot: WalletSnapshot;
  // false (lo normal): la franja ya trae pasos y Puntos dibujados con la letra de la app, el iPhone no escribe nada encima.
  // true: respaldo si no se pudo dibujar la franja; el iPhone escribe PUNTOS y PASOS DE HOY con su letra.
  nativeText?: boolean;
}) {
  const s = opts.snapshot;
  const left = Math.max(0, s.goal - s.stamps);
  return {
    formatVersion: 1,
    passTypeIdentifier: PASS_TYPE_ID,
    teamIdentifier: opts.teamId,
    serialNumber: opts.serial,
    organizationName: 'Camina',
    description: 'Tarjeta Camina',
    foregroundColor: COLORS.foreground,
    backgroundColor: COLORS.background,
    labelColor: COLORS.label,
    webServiceURL: opts.webServiceURL,
    authenticationToken: opts.authToken,
    // El pase lleva la clave que lo actualiza: no se puede reenviar a otra persona desde la Wallet.
    sharingProhibited: true,
    suppressStripShine: true,
    associatedStoreIdentifiers: [APP_STORE_ID],
    appLaunchURL: 'camina://tarjetas',
    storeCard: {
      ...(opts.nativeText
        ? {
            headerFields: [{ key: 'puntos', label: 'PUNTOS', value: fmt(s.points), textAlignment: 'PKTextAlignmentRight' }],
            primaryFields: [{ key: 'pasos', label: 'PASOS DE HOY', value: fmt(s.steps) }],
          }
        : {}),
      backFields: [
        {
          key: 'premio',
          label: left === 0 ? 'Tarjeta llena' : 'Próximo premio',
          value: nextPrizeText(s.stamps, s.goal),
          // Solo este campo avisa en la pantalla de bloqueo cuando cambia (los pasos cambian todo el día y no deben avisar).
          changeMessage: 'Camina: %@',
        },
        { key: 'meta', label: 'Meta diaria', value: `${fmt(s.daily_goal)} pasos` },
        { key: 'racha', label: 'Racha', value: `${s.streak} ${plural(s.streak, 'día', 'días')}` },
        {
          key: 'fidelidad',
          label: 'Tarjeta de fidelidad',
          value: `Llevas ${s.stamps} de ${s.goal} sellos. Cada canje que confirma un comercio suma un sello, en cualquier comercio de Camina. Con ${s.goal} sellos eliges un premio gratis.`,
        },
        {
          key: 'actualizar',
          label: 'Se actualiza sola',
          value: 'Tus pasos, Puntos y sellos se actualizan durante el día. Para verla al instante, desliza hacia abajo aquí.',
        },
        { key: 'web', label: 'Camina', value: SITE, attributedValue: `<a href="${SITE}">caminaapp.com</a>` },
      ],
    },
  };
}
