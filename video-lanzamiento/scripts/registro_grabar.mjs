import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const NOW = new Date('2026-12-16T15:20:00Z'); // 11:20 Bolivia (no se ve fecha)
const OUT = process.argv[2]; const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const UID = '11111111-1111-4111-8111-111111111111';
const dk = (d) => new Date(d.getTime() - 4 * 3600e3).toISOString().slice(0, 10);
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const exp = Math.floor(Date.now() / 1000) + 86400 * 30;
const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: UID, exp, role: 'authenticated', aud: 'authenticated' })}.x`;
const user = { id: UID, aud: 'authenticated', role: 'authenticated', email: 'valentina@ejemplo.com', app_metadata: { provider: 'email' }, user_metadata: {}, created_at: '2026-12-16T00:00:00Z' };
const session = { access_token: jwt, refresh_token: 'r', expires_in: 86400 * 30, expires_at: exp, token_type: 'bearer', user };
const fullProfile = { id: UID, full_name: 'Valentina', zone: null, interests: [], photo_url: null, daily_goal: 5000, ranking_visible: true, dark_mode: true, referred_by: null, terms_accepted_at: '2026-12-16T00:00:00Z', city: 'Tarija', bio: null, created_at: '2026-12-16T00:00:00Z', birth_date: '1998-04-15', nearby_alerts: true };
const emptyProfile = { ...fullProfile, full_name: '', terms_accepted_at: null, city: null, birth_date: null };
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
async function run(sc) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, locale: 'es-BO', timezoneId: 'America/La_Paz', colorScheme: 'dark' });
  await ctx.clock.install({ time: NOW });
  const profile = sc.profile;
  await ctx.addInitScript(([s, withSession, intro]) => {
    if (withSession) localStorage.setItem('sb-demo-auth-token', JSON.stringify(s));
    for (const k of ['camina_onboarding_seen', 'camina_tab_tour_seen', 'camina_profile_hint_seen', 'camina_review_asked', 'camina_sensor_permission_asked']) localStorage.setItem(k, '1');
    if (intro) localStorage.setItem('camina_intro_seen', '1');
    localStorage.setItem('camina_push_prompt_dismissed_at', String(Date.now()));
    localStorage.setItem('camina_dark_mode', '1');
    localStorage.setItem('camina_welcomed_11111111-1111-4111-8111-111111111111', '1');
    localStorage.setItem('camina_glass_level', '0');
  }, [session, !!sc.session, !!sc.intro]);
  const rpcs = { user_points_balance: 0, points_expiring_soon: [], my_weekly_rank: [], global_weekly_ranking: [], community_weekly_average: 0, ...sc.rpcs };
  const tables = { profiles: profile, steps_daily: [], points_ledger: [], cities: [{ name: 'Tarija', active: true, sort: 1 }, { name: 'Santa Cruz', active: true, sort: 2 }, { name: 'Cochabamba', active: true, sort: 3 }, { name: 'La Paz', active: true, sort: 4 }], zones: [], ...sc.tables };
  await ctx.route('https://demo.supabase.co/**', async (route) => {
    const req = route.request(); const u = new URL(req.url()); const p = u.pathname; let body = {};
    if (p.startsWith('/auth/v1/user')) body = user;
    else if (p.startsWith('/auth/v1/token')) body = session;
    else if (p.startsWith('/rest/v1/rpc/')) { const fn = p.split('/').pop(); body = rpcs[fn] ?? null; }
    else if (p.startsWith('/rest/v1/')) { const t = p.split('/')[3]; const isObj = (req.headers()['accept'] || '').includes('vnd.pgrst.object'); let rows = tables[t] ?? []; if (req.method() === 'GET') body = isObj ? (Array.isArray(rows) ? rows[0] ?? null : rows) : (Array.isArray(rows) ? rows : [rows]); else body = isObj ? (Array.isArray(rows) ? rows[0] ?? null : rows) : []; }
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': '0-0/*' }, body: JSON.stringify(body) });
  });
  await ctx.route('https://realtime.demo.supabase.co/**', (r) => r.abort());
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERR', sc.name, e.message.slice(0, 160)));
  await page.goto('http://localhost:8081' + sc.path, { waitUntil: 'domcontentloaded' }).catch(() => {});
  for (let i = 0; i < 60; i++) { await page.clock.runFor(100); await page.waitForTimeout(40); }
  await page.addStyleTag({ content: '#error-toast{display:none !important}' }).catch(() => {});
  const dir = `${OUT}/${sc.name}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  let n = 0;
  const shot = async (k) => { for (let i = 0; i < k; i++) { if (sc.stepsAt) await page.evaluate((v) => { globalThis.__steps = v; }, sc.stepsAt(n)); await page.clock.runFor(1000 / 30); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(0)))); await page.screenshot({ path: `${dir}/${String(n++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 }); } };
  for (const a of sc.acts) {
    if (a.frames) await shot(a.frames);
    else if (a.click) await page.getByText(a.click, { exact: true }).first().click({ timeout: 4000 }).catch(() => console.log('noclick', a.click));
    else if (a.label) await page.getByLabel(a.label, { exact: true }).first().click({ timeout: 4000 }).catch(() => console.log('nolabel', a.label));
    else if (a.fill) { const el = page.getByLabel(a.fill, { exact: true }).first(); await el.click().catch(() => console.log('nofill', a.fill)); for (const ch of a.text) { await page.keyboard.type(ch); await shot(a.per ?? 2); } }
    else if (a.blur) await page.evaluate(() => document.activeElement?.blur());
    else if (a.mark) console.log('MARK', sc.name, a.mark, n);
  }
  console.log('OK', sc.name, n);
  await ctx.close();
}
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const SC = [
  { name: 'welcome', path: '/welcome', profile: null, acts: [{ frames: 3 }] },
  { name: 'bienvenida', path: '/bienvenida', session: 1, profile: emptyProfile, acts: [{ frames: 75 }] },
  { name: 'perfil', path: '/perfil', session: 1, intro: 1, profile: emptyProfile, acts: [{ frames: 6 }, { mark: 'nombre' }, { fill: 'Nombre', text: 'Valentina', per: 2 }, { fill: 'Día de nacimiento', text: '15', per: 2 }, { fill: 'Mes de nacimiento', text: '04', per: 2 }, { fill: 'Año de nacimiento', text: '1998', per: 2 }, { blur: 1 }, { frames: 4 }, { mark: 'tarija' }, { click: 'Tarija' }, { frames: 12 }, { mark: 'terminos' }, { label: 'Acepto los Términos de uso y la Política de privacidad de Camina' }, { frames: 20 }] },
  { name: 'meta', path: '/meta', session: 1, intro: 1, profile: { ...fullProfile }, acts: [{ frames: 6 }] },
  { name: 'permisos', path: '/permisos', session: 1, intro: 1, profile: { ...fullProfile }, acts: [{ frames: 10 }, { mark: 'pasos' }, { click: 'Activar' }, { frames: 30 }, { mark: 'avisos' }, { click: 'Activar' }, { frames: 30 }] },
  { name: 'inicio', path: '/', session: 1, intro: 1, profile: { ...fullProfile }, stepsAt: (n) => Math.max(0, Math.min(5000, (n - 6) * 50)), acts: [{ frames: 130 }] },
];
for (const sc of SC) if (!ONLY.length || ONLY.includes(sc.name)) await run(sc);
await browser.close();
