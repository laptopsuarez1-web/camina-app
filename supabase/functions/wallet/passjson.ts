// Contenido del pase de Camina para Apple Wallet (pass.json). Sin dependencias: se prueba con deno o node.
// Diseño "A" que eligió Marcos (1 dic 2026): negra y menta, sin QR, sin dorado, todo con la letra de la app.
//   - Arriba: logo de Camina (ícono + "Camina" en Plus Jakarta Sans, imagen; no texto del iPhone).
//   - Franja (strip.ts, dibujada para cada persona): pasos de hoy y Puntos, "TARJETA DE FIDELIDAD 6 de 10" con la barra
//     de 10 canjes, y abajo META y RACHA. El iPhone no escribe nada adelante (su letra es fina).
//   - Abajo: QR de invitación (el link de siempre, caminaapp.com/r/<id>): quien lo escanea baja Camina o te agrega, y te da
//     5 Puntos cuando se registra y consigue su primer Punto. Apple deja ese espacio solo para un código (el alto es fijo).
//   - Atrás: próximo premio, meta, racha y cómo funciona.
export const PASS_TYPE_ID = 'pass.bo.camina.app';
// App de Camina en el App Store (el pase muestra "Abrir Camina" y la abre en Tarjetas).
export const APP_STORE_ID = 6826526102;
export const SITE = 'https://caminaapp.com';
// Negro de la tarjeta "A". Debe coincidir con BG en strip.ts y THEMES.negro en supabase/scripts/wallet-assets.mjs.
export const COLORS = { background: 'rgb(11, 11, 12)', foreground: 'rgb(255, 255, 255)', label: 'rgb(98, 240, 182)' };

export type WalletSnapshot = {
  steps: number;
  daily_goal: number;
  stamps: number;
  goal: number;
  points: number;
  streak: number;
};

// Link de invitación (igual que referralLink en apps/mobile/src/constants/sharing.ts).
export function inviteLink(userId: string) {
  return `${SITE}/r/${userId}`;
}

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
  // Dueño de la tarjeta: con esto va el QR de invitación abajo.
  invite?: { userId: string; firstName?: string | null };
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
    ...(opts.invite
      ? {
          barcodes: [
            {
              format: 'PKBarcodeFormatQR',
              message: inviteLink(opts.invite.userId),
              messageEncoding: 'iso-8859-1',
              altText: opts.invite.firstName ? `Camina con ${opts.invite.firstName}` : 'Camina conmigo',
            },
          ],
        }
      : {}),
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
        ...(opts.invite
          ? [
              {
                key: 'invitar',
                label: 'Invita amigos con el QR',
                value: 'Muestra el QR de tu tarjeta. Por cada amigo que se suma con él ganas 5 Puntos, cuando consigue su primer Punto.',
              },
            ]
          : []),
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
