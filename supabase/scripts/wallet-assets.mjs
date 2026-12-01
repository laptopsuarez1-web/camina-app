// Genera las imágenes del pase de Apple Wallet en apps/partner/public/wallet/ (la función wallet las baja de caminaapp.com/wallet/...):
// la franja con 0 a 10 monedas (3 tamaños), el logo y el ícono.
// Uso (desde la raíz del repo):  node supabase/scripts/wallet-assets.mjs
// Necesita playwright (chromium). Las monedas salen de apps/mobile/assets/camina-coin-gold.png.
//
// Medidas: la franja de un pase storeCard mide 375 x 144 puntos (1125 x 432 en @3x). Si la imagen tiene otra proporción,
// Wallet la agranda hasta llenar el espacio y CORTA los costados (eso cortaba las monedas en la versión anterior, de 123 de alto).
// Encima de la franja el iPhone escribe los pasos de hoy (arriba a la izquierda, hasta y≈98 y x≈205 con 6 cifras), así que:
//   - las 10 monedas van en una fila abajo (y 110 a 135), de borde a borde con 19 puntos de margen;
//   - arriba a la derecha va "FIDELIDAD / 4 de 10", lejos de los pasos.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const b64 = (p) => readFileSync(p).toString('base64');
const coin = b64('apps/mobile/assets/camina-coin-gold.png');
const logo = b64('apps/mobile/assets/logo-mint.png');
const jakarta = (w) => b64(`apps/mobile/assets/fonts/PlusJakartaSans_${w}.ttf`);

export const STRIP = { W: 375, H: 144, MARGIN: 19, COIN: 25, COIN_TOP: 110 };
const MINT = '#62F0B6';
const BG = '#0A0A0B'; // mismo negro que backgroundColor del pase: la franja no se nota como una caja aparte

const fonts = `
@font-face{font-family:J;font-weight:500;src:url(data:font/ttf;base64,${jakarta('500Medium')})}
@font-face{font-family:J;font-weight:700;src:url(data:font/ttf;base64,${jakarta('700Bold')})}
@font-face{font-family:J;font-weight:400;src:url(data:font/ttf;base64,${jakarta('400Regular')})}`;

export function stripHtml(on) {
  const { W, H, MARGIN, COIN, COIN_TOP } = STRIP;
  const pitch = (W - 2 * MARGIN - COIN) / 9;
  const coins = Array.from({ length: 10 }, (_, i) => {
    const left = MARGIN + i * pitch;
    if (i < on) return `<img src="data:image/png;base64,${coin}" style="position:absolute;left:${left}px;top:${COIN_TOP}px;width:${COIN}px;height:${COIN}px">`;
    return `<div style="position:absolute;left:${left}px;top:${COIN_TOP}px;width:${COIN}px;height:${COIN}px;border-radius:50%;box-sizing:border-box;border:1.25px solid rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;font:600 10.5px J;color:rgba(255,255,255,.5)">${i + 1}</div>`;
  }).join('');
  const done = on >= 10;
  return `<html><head><style>${fonts}</style></head><body style="margin:0;width:${W}px;height:${H}px;position:relative;overflow:hidden;background:${BG}">
<div style="position:absolute;right:${MARGIN}px;top:25px;text-align:right">
  <div style="font:700 10px J;letter-spacing:1.4px;color:${MINT}">${done ? 'PREMIO LISTO' : 'FIDELIDAD'}</div>
  <div style="margin-top:3px;font:400 21px J;letter-spacing:-.2px;color:#fff">${on}<span style="color:rgba(255,255,255,.55);font-size:15px"> de 10</span></div>
</div>
${coins}
</body></html>`;
}

const iconHtml = (s) => `<html><body style="margin:0;width:${s}px;height:${s}px;background:#200A52"><img src="data:image/png;base64,${logo}" style="width:${s}px;height:${s}px;display:block"></body></html>`;
const logoHtml = (s) => `<html><body style="margin:0;width:${s}px;height:${s}px;background:transparent"><img src="data:image/png;base64,${logo}" style="width:${s}px;height:${s}px;display:block"></body></html>`;

async function main() {
  const browser = await chromium.launch();
  const out = {};
  async function shot(html, w, h, scale, omitBg = false) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    const buf = await page.screenshot({ omitBackground: omitBg });
    await page.close();
    return buf;
  }
  const sfx = (sc) => (sc === 1 ? '' : `@${sc}x`);
  for (let on = 0; on <= 10; on++) {
    for (const sc of [1, 2, 3]) out[`strip${on}${sfx(sc)}`] = await shot(stripHtml(on), STRIP.W, STRIP.H, sc);
  }
  for (const sc of [1, 2, 3]) {
    out[`icon${sfx(sc)}`] = await shot(iconHtml(29), 29, 29, sc);
    out[`logo${sfx(sc)}`] = await shot(logoHtml(40), 40, 40, sc, true);
  }
  await browser.close();
  const dir = 'apps/partner/public/wallet';
  mkdirSync(dir, { recursive: true });
  for (const [k, v] of Object.entries(out)) writeFileSync(`${dir}/${k}.png`, v);
  console.log('listo', Object.keys(out).length, 'imágenes');
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
