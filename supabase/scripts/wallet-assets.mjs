// Genera supabase/functions/wallet/assets.ts: la franja del pase con 0 a 10 monedas (3 tamaños), el logo y el ícono.
// Uso (desde la raíz del repo):  node supabase/scripts/wallet-assets.mjs
// Necesita playwright (chromium). Las monedas salen de apps/mobile/assets/camina-coin-gold.png.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';

const coin = readFileSync('apps/mobile/assets/camina-coin-gold.png').toString('base64');
const logo = readFileSync('apps/mobile/assets/logo-mint.png').toString('base64');
const W = 375, H = 123; // puntos de la franja de un pase storeCard

const stripHtml = (on) => `<html><body style="margin:0;background:#131317;width:${W}px;height:${H}px;position:relative;overflow:hidden">
<div style="position:absolute;right:16px;top:50%;transform:translateY(-50%);display:grid;grid-template-columns:repeat(5,22px);gap:9px">
${Array.from({ length: 10 }, (_, i) => i < on
  ? `<img src="data:image/png;base64,${coin}" style="width:22px;height:22px;display:block">`
  : `<div style="width:22px;height:22px;border-radius:50%;box-sizing:border-box;border:1.2px solid rgba(255,255,255,.28)"></div>`).join('')}
</div></body></html>`;

const iconHtml = (s) => `<html><body style="margin:0;width:${s}px;height:${s}px;background:#200A52"><img src="data:image/png;base64,${logo}" style="width:${s}px;height:${s}px;display:block"></body></html>`;
const logoHtml = (s) => `<html><body style="margin:0;width:${s}px;height:${s}px;background:transparent"><img src="data:image/png;base64,${logo}" style="width:${s}px;height:${s}px;display:block"></body></html>`;

const browser = await chromium.launch();
const out = {};
async function shot(html, w, h, scale, omitBg = false) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  await page.setContent(html);
  const buf = await page.screenshot({ omitBackground: omitBg });
  await page.close();
  return buf.toString('base64');
}
for (let on = 0; on <= 10; on++) {
  for (const sc of [1, 2, 3]) out[`strip${on}${sc === 1 ? '' : `@${sc}x`}`] = await shot(stripHtml(on), W, H, sc);
}
for (const sc of [1, 2, 3]) {
  out[`icon${sc === 1 ? '' : `@${sc}x`}`] = await shot(iconHtml(29), 29, 29, sc);
  out[`logo${sc === 1 ? '' : `@${sc}x`}`] = await shot(logoHtml(40), 40, 40, sc, true);
}
await browser.close();
const lines = Object.entries(out).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
writeFileSync('supabase/functions/wallet/assets.ts',
  `// Generado por supabase/scripts/wallet-assets.mjs. No editar a mano.\nexport const ASSETS_B64: Record<string, string> = {\n${lines.join('\n')}\n};\n`);
console.log('listo', Object.keys(out).length, 'imágenes');
