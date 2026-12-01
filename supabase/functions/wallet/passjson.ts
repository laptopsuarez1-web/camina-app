// Contenido del pase de Camina para Apple Wallet (pass.json). Sin dependencias: se prueba con deno o node.
// Diseño "A2" rehecho para que nada se corte en el iPhone:
//   - Arriba: logo de Camina y PUNTOS.
//   - Franja (imagen 375x144 de caminaapp.com/wallet): los pasos de hoy los escribe el iPhone grandes a la izquierda;
//     la imagen trae "FIDELIDAD 4 de 10" arriba a la derecha y las 10 monedas en fila abajo.
//   - Una sola fila con 3 campos cortos: PRÓXIMO PREMIO, META y RACHA. Un storeCard junta los campos secundarios y
//     auxiliares en UNA fila de máximo 4; con 4 campos largos el iPhone los corta ("TARJETA DE FIDEL…").
//   - Abajo: el código QR para invitar amigos (es el único elemento que Wallet pone en esa parte; sin código queda vacía).

export const PASS_TYPE_ID = 'pass.bo.camina.app';
// App de Camina en el App Store (el pase muestra "Abrir Camina" y la abre en Tarjetas).
export const APP_STORE_ID = 6826526102;
export const SITE = 'https://caminaapp.com';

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

export function referralLink(userId: string) {
  return `${SITE}/r/${userId}`;
}

export function buildPassJson(opts: {
  serial: string;
  authToken: string;
  webServiceURL: string;
  teamId: string;
  snapshot: WalletSnapshot;
  userId?: string;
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
    logoText: 'Camina',
    foregroundColor: 'rgb(255, 255, 255)',
    backgroundColor: 'rgb(10, 10, 11)',
    labelColor: 'rgb(98, 240, 182)',
    webServiceURL: opts.webServiceURL,
    authenticationToken: opts.authToken,
    // El pase lleva la clave que lo actualiza: no se puede reenviar a otra persona desde la Wallet.
    sharingProhibited: true,
    suppressStripShine: true,
    associatedStoreIdentifiers: [APP_STORE_ID],
    appLaunchURL: 'camina://tarjetas',
    ...(opts.userId
      ? {
          barcodes: [
            {
              format: 'PKBarcodeFormatQR',
              message: referralLink(opts.userId),
              messageEncoding: 'iso-8859-1',
              altText: 'Escanea y súmate a Camina',
            },
          ],
        }
      : {}),
    storeCard: {
      headerFields: [{ key: 'puntos', label: 'PUNTOS', value: fmt(s.points), textAlignment: 'PKTextAlignmentRight' }],
      primaryFields: [{ key: 'pasos', label: 'PASOS DE HOY', value: fmt(s.steps) }],
      secondaryFields: [
        {
          key: 'premio',
          label: left === 0 ? 'TARJETA LLENA' : 'PRÓXIMO PREMIO',
          value: nextPrizeText(s.stamps, s.goal),
          // Solo este campo avisa en la pantalla de bloqueo cuando cambia (los pasos cambian todo el día y no deben avisar).
          changeMessage: 'Camina: %@',
        },
      ],
      auxiliaryFields: [
        { key: 'meta', label: 'META', value: fmt(s.daily_goal), textAlignment: 'PKTextAlignmentCenter' },
        { key: 'racha', label: 'RACHA', value: `${s.streak} ${plural(s.streak, 'día', 'días')}`, textAlignment: 'PKTextAlignmentRight' },
      ],
      backFields: [
        {
          key: 'fidelidad',
          label: 'Tarjeta de fidelidad',
          value: `Llevas ${s.stamps} de ${s.goal} sellos. Cada canje que confirma un comercio suma un sello, en cualquier comercio de Camina. Con ${s.goal} sellos eliges un premio gratis.`,
        },
        {
          key: 'invita',
          label: 'Invita a tus amigos',
          value: 'Muestra el código de esta tarjeta: quien lo escanea descarga Camina con tu invitación.',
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
