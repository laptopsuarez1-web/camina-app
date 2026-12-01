// Contenido del pase de Camina para Apple Wallet (pass.json). Sin dependencias: se prueba con node.
// Diseño "A2": negro, etiquetas en verde menta, pasos de hoy grandes y las 10 monedas de la tarjeta en la franja.

export const PASS_TYPE_ID = 'pass.bo.camina.app';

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

// Texto de "Próximo premio": cuántos canjes faltan.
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
}) {
  const s = opts.snapshot;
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
    storeCard: {
      headerFields: [{ key: 'puntos', label: 'PUNTOS', value: fmt(s.points), textAlignment: 'PKTextAlignmentRight' }],
      primaryFields: [{ key: 'pasos', label: 'PASOS DE HOY', value: fmt(s.steps) }],
      secondaryFields: [
        {
          key: 'fidelidad',
          label: 'TARJETA DE FIDELIDAD',
          value: `${s.stamps} de ${s.goal}`,
        },
      ],
      auxiliaryFields: [
        {
          key: 'premio',
          label: 'PRÓXIMO PREMIO',
          value: nextPrizeText(s.stamps, s.goal),
          // Solo este campo avisa en la pantalla de bloqueo cuando cambia (los pasos cambian todo el día y no deben avisar).
          changeMessage: 'Tu tarjeta Camina: %@',
        },
        { key: 'meta', label: 'META', value: fmt(s.daily_goal), textAlignment: 'PKTextAlignmentCenter' },
        { key: 'racha', label: 'RACHA', value: `${s.streak} ${plural(s.streak, 'día', 'días')}`, textAlignment: 'PKTextAlignmentRight' },
      ],
      backFields: [
        { key: 'info', label: 'Cómo funciona', value: 'Cada canje confirmado por un comercio suma un sello. Con 10 sellos eliges un premio gratis. Para actualizar, desliza hacia abajo en el reverso del pase.' },
        { key: 'web', label: 'Camina', value: 'https://caminaapp.com' },
      ],
    },
  };
}
