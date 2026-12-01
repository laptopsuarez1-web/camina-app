// Tarjeta de Camina en Apple Wallet.
//   POST /wallet                      { action: 'link' }  (con la sesión de la app) -> { url, pass, serial, token }
//        url  = página de Camina (caminaapp.com/wallet/agregar) que abre el pase: es lo que se ve si la app usa el navegador.
//        pass = el .pkpass directo; la app con el módulo nativo lo baja y muestra la hoja "Agregar" de Apple sin salir de Camina.
//   GET  /wallet/pass/{serial}?t=...  descarga el .pkpass (la clave del pase va en t). caminaapp.com/wallet/pase/... lo sirve por acá.
//   Servicio web que exige Apple (https://developer.apple.com/documentation/walletpasses/adding-a-web-service-to-update-passes):
//   POST|DELETE /wallet/v1/devices/{dev}/registrations/{passType}/{serial}
//   GET  /wallet/v1/devices/{dev}/registrations/{passType}?passesUpdatedSince=
//   GET  /wallet/v1/passes/{passType}/{serial}      POST /wallet/v1/log
//   POST /wallet/push                 (solo con la service role key) revisa los pases y avisa a Apple de los que cambiaron.
// Se despliega SIN verificar JWT (Apple no manda sesión de Supabase): supabase functions deploy wallet --no-verify-jwt
// Secrets: WALLET_PASS_CERT, WALLET_PASS_KEY, WALLET_WWDR (PEM), APPLE_TEAM_ID. SUPABASE_URL/ANON/SERVICE ya existen.

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { PASS_TYPE_ID, SITE, buildPassJson, coinsOn, type WalletSnapshot } from './passjson.ts';
import { buildPkpass } from './pkpass.ts';
import { STRIP_W, stripSvg } from './strip.ts';
import { initWasm, Resvg } from 'npm:@resvg/resvg-wasm@2.6.2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, DELETE, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const BASE_URL = `${SUPABASE_URL}/functions/v1/wallet`;
const admin = () => createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

// Cuando cambia el diseño del pase, los pases que ya están en los iPhone se tienen que bajar de nuevo aunque los datos no
// hayan cambiado: para Apple, un pase cambió si su fecha es más nueva. Subir esta fecha en cada cambio de diseño.
const DESIGN_AT = Date.parse('2026-12-01T21:10:00Z');
const passTime = (updatedAt: string) => Math.max(new Date(updatedAt).getTime(), DESIGN_AT);

// Los secretos se pegaron en el panel de Supabase a veces con comillas y con "\n" escrito: se limpian acá.
const pem = (name: string) =>
  (Deno.env.get(name) ?? '').trim().replace(/^["']+|["']+$/g, '').replace(/\\n/g, '\n').trim();

// Imágenes del pase (franja con las monedas que lleva la persona, logo e ícono): están en caminaapp.com/wallet/.
// Se bajan una sola vez y quedan en memoria mientras la función siga viva.
const ASSET_BASE = Deno.env.get('WALLET_ASSET_BASE') ?? 'https://caminaapp.com/wallet';
const assetCache = new Map<string, Uint8Array>();

async function asset(name: string) {
  const hit = assetCache.get(name);
  if (hit) return hit;
  const res = await fetch(`${ASSET_BASE}/${name}`);
  if (!res.ok) throw new Error(`imagen ${name}: ${res.status}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  assetCache.set(name, bytes);
  return bytes;
}

// La franja se dibuja para cada persona (pasos, Puntos y monedas con la letra de la app): SVG -> PNG con resvg.
// La letra (Plus Jakarta Sans) y el motor (resvg.wasm) se bajan de caminaapp.com/wallet una vez por arranque.
const FONT_FILES = ['PlusJakartaSans_700Bold.ttf', 'PlusJakartaSans_800ExtraBold.ttf'];
let resvgReady: Promise<void> | null = null;

async function renderStrip(snap: WalletSnapshot) {
  resvgReady ??= asset('resvg.wasm').then((w) => initWasm(w)).catch((e) => {
    resvgReady = null;
    throw e;
  });
  await resvgReady;
  const fonts = await Promise.all(FONT_FILES.map((f) => asset(`fonts/${f}`)));
  const svg = stripSvg(snap);
  const out: Record<string, Uint8Array> = {};
  for (const [sc, w] of [['', STRIP_W], ['@2x', STRIP_W * 2], ['@3x', STRIP_W * 3]] as const) {
    const r = new Resvg(svg, { fitTo: { mode: 'width', value: w }, font: { fontBuffers: fonts, defaultFontFamily: 'Plus Jakarta Sans' } });
    out[`strip${sc}.png`] = r.render().asPng();
    r.free();
  }
  return out;
}

// drawn = true: la franja trae los números dibujados. Si no se pudo dibujar (algo falló al bajar la letra o el motor),
// se usa la franja fija con las monedas y el iPhone escribe Puntos y pasos con su letra: la tarjeta nunca queda sin datos.
async function passFiles(snap: WalletSnapshot): Promise<{ files: Record<string, Uint8Array>; drawn: boolean }> {
  const files: Record<string, Uint8Array> = {};
  await Promise.all(
    ['', '@2x', '@3x'].flatMap((sc) => [
      asset(`icon${sc}.png`).then((b) => { files[`icon${sc}.png`] = b; }),
      asset(`logo${sc}.png`).then((b) => { files[`logo${sc}.png`] = b; }),
    ]),
  );
  try {
    Object.assign(files, await renderStrip(snap));
    return { files, drawn: true };
  } catch (e) {
    console.error('wallet: no se pudo dibujar la franja, va la fija', e);
    const on = coinsOn(snap);
    await Promise.all(['', '@2x', '@3x'].map((sc) => asset(`strip${on}${sc}.png`).then((b) => { files[`strip${sc}.png`] = b; })));
    return { files, drawn: false };
  }
}

// Dueño del pase y su primer nombre, para el QR de invitación ("Escanea y camina con Marcos").
async function passOwner(serial: string) {
  const db = admin();
  const { data: pass } = await db.from('wallet_passes').select('user_id').eq('serial', serial).maybeSingle();
  if (!pass?.user_id) return undefined;
  const { data: prof } = await db.from('profiles').select('full_name').eq('id', pass.user_id).maybeSingle();
  const first = String(prof?.full_name ?? '').trim().split(/\s+/)[0] ?? '';
  return { userId: pass.user_id as string, firstName: first ? first.slice(0, 18) : null };
}

async function makePkpass(serial: string, authToken: string, snapshot: WalletSnapshot) {
  const teamId = Deno.env.get('APPLE_TEAM_ID') ?? '';
  const invite = await passOwner(serial).catch(() => undefined);
  // Apple agrega "/v1/..." por su cuenta: webServiceURL va SIN /v1 (con /v1 llamaba a .../v1/v1/... y el pase nunca se registraba).
  const { files, drawn } = await passFiles(snapshot);
  const passJson = buildPassJson({ serial, authToken, webServiceURL: BASE_URL, teamId, snapshot, nativeText: !drawn, invite });
  return buildPkpass({
    passJson,
    files,
    certPem: pem('WALLET_PASS_CERT'),
    keyPem: pem('WALLET_PASS_KEY'),
    wwdrPem: pem('WALLET_WWDR'),
  });
}

function pkpassResponse(bytes: Uint8Array, updatedAt: string) {
  return new Response(bytes as unknown as BodyInit, {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.apple.pkpass',
      'Content-Disposition': 'attachment; filename="Camina.pkpass"',
      'Last-Modified': new Date(passTime(updatedAt)).toUTCString(),
      'Cache-Control': 'no-store',
    },
  });
}

// ApplePass <clave>
function applePassToken(req: Request) {
  const h = req.headers.get('authorization') ?? '';
  return h.startsWith('ApplePass ') ? h.slice('ApplePass '.length).trim() : '';
}

async function pushAll(serials: string[]) {
  // Apple pide un aviso vacío por cada teléfono registrado, con el certificado del pase.
  const cert = pem('WALLET_PASS_CERT');
  const key = pem('WALLET_PASS_KEY');
  // deno-lint-ignore no-explicit-any
  const client = (Deno as any).createHttpClient({ cert, key, http2: true });
  const db = admin();
  let sent = 0;
  let failed = 0;
  for (const serial of serials) {
    const { data: regs } = await db.from('wallet_registrations').select('device_id, push_token').eq('serial', serial);
    for (const r of regs ?? []) {
      try {
        // deno-lint-ignore no-explicit-any
        const res = await fetch(`https://api.push.apple.com/3/device/${r.push_token}`, {
          method: 'POST',
          headers: { 'apns-topic': PASS_TYPE_ID },
          body: '{}',
          client,
        } as any);
        if (res.ok) sent++;
        else {
          failed++;
          console.warn('wallet push: Apple respondió', res.status, await res.text());
          // 410 = el pase ya no está en ese teléfono.
          if (res.status === 410) await db.from('wallet_registrations').delete().eq('device_id', r.device_id).eq('serial', serial);
        }
      } catch (e) {
        failed++;
        console.warn('wallet push: error', e);
      }
    }
  }
  return { sent, failed };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  const url = new URL(req.url);
  const i = url.pathname.indexOf('/wallet');
  const rest = (i >= 0 ? url.pathname.slice(i + '/wallet'.length) : url.pathname).replace(/\/+$/, '');
  const parts = rest.split('/').filter(Boolean);
  // Los primeros pases (1 dic 2026) salieron con webServiceURL terminado en /v1 y Apple llama a /v1/v1/...: se aceptan igual
  // para que esos pases se registren y bajen solos la versión nueva.
  if (parts[0] === 'v1' && parts[1] === 'v1') parts.shift();

  try {
    // ---- La app pide el enlace para agregar el pase ----
    if (parts.length === 0 && req.method === 'POST') {
      const auth = req.headers.get('authorization') ?? '';
      const userClient = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
      const { data: userData, error: userErr } = await userClient.auth.getUser();
      if (userErr || !userData.user) return json({ error: 'No autorizado' }, 401);
      const { data, error } = await userClient.rpc('wallet_link');
      if (error || !data) return json({ error: 'No pudimos preparar tu tarjeta' }, 500);
      if (!pem('WALLET_PASS_CERT') || !pem('WALLET_PASS_KEY') || !pem('WALLET_WWDR')) return json({ error: 'Tarjeta en Wallet todavía no disponible' }, 503);
      const q = `?s=${data.serial}&t=${data.token}`;
      return json({
        url: `${SITE}/wallet/agregar${q}`,
        pass: `${BASE_URL}/pass/${data.serial}?t=${data.token}`,
        serial: data.serial,
        token: data.token,
        passTypeIdentifier: PASS_TYPE_ID,
      });
    }

    // ---- Descarga del .pkpass (Safari) ----
    if (parts[0] === 'pass' && parts.length === 2 && req.method === 'GET') {
      const serial = parts[1];
      const token = url.searchParams.get('t') ?? '';
      if (!UUID.test(serial) || !token) return json({ error: 'No encontrado' }, 404);
      const { data } = await admin().rpc('wallet_pass_refresh', { p_serial: serial, p_token: token });
      if (!data) return json({ error: 'No encontrado' }, 404);
      return pkpassResponse(await makePkpass(serial, data.auth_token, data.snapshot), data.updated_at);
    }

    // ---- Servicio web de Apple ----
    if (parts[0] === 'v1') {
      // Registrar / quitar un teléfono
      if (parts[1] === 'devices' && parts[3] === 'registrations' && parts.length === 6) {
        const deviceId = parts[2];
        const serial = parts[5];
        if (parts[4] !== PASS_TYPE_ID || !UUID.test(serial)) return new Response(null, { status: 404 });
        const db = admin();
        const { data } = await db.rpc('wallet_pass_refresh', { p_serial: serial, p_token: applePassToken(req) });
        if (!data) return new Response(null, { status: 401 });
        if (req.method === 'POST') {
          const body = await req.json().catch(() => ({}));
          const pushToken = typeof body.pushToken === 'string' ? body.pushToken : '';
          if (!pushToken) return new Response(null, { status: 400 });
          const { data: existing } = await db.from('wallet_registrations').select('device_id').eq('device_id', deviceId).eq('serial', serial).maybeSingle();
          await db.from('wallet_registrations').upsert({ device_id: deviceId, serial, push_token: pushToken }, { onConflict: 'device_id,serial' });
          return new Response(null, { status: existing ? 200 : 201 });
        }
        if (req.method === 'DELETE') {
          await db.from('wallet_registrations').delete().eq('device_id', deviceId).eq('serial', serial);
          return new Response(null, { status: 200 });
        }
      }

      // Qué pases de ese teléfono cambiaron
      if (parts[1] === 'devices' && parts[3] === 'registrations' && parts.length === 5 && req.method === 'GET') {
        if (parts[4] !== PASS_TYPE_ID) return new Response(null, { status: 404 });
        const db = admin();
        const { data: regs } = await db.from('wallet_registrations').select('serial').eq('device_id', parts[2]);
        const since = url.searchParams.get('passesUpdatedSince');
        const sinceMs = since ? Number(since) : 0;
        const changed: string[] = [];
        let last = sinceMs;
        for (const r of regs ?? []) {
          const { data } = await db.rpc('wallet_pass_refresh', { p_serial: r.serial });
          if (!data) continue;
          const t = passTime(data.updated_at);
          if (t > sinceMs) {
            changed.push(r.serial);
            last = Math.max(last, t);
          }
        }
        if (changed.length === 0) return new Response(null, { status: 204 });
        return json({ serialNumbers: changed, lastUpdated: String(last) });
      }

      // El pase actualizado
      if (parts[1] === 'passes' && parts.length === 4 && req.method === 'GET') {
        const serial = parts[3];
        if (parts[2] !== PASS_TYPE_ID || !UUID.test(serial)) return new Response(null, { status: 404 });
        const { data } = await admin().rpc('wallet_pass_refresh', { p_serial: serial, p_token: applePassToken(req) });
        if (!data) return new Response(null, { status: 401 });
        const ims = req.headers.get('if-modified-since');
        // If-Modified-Since viene con precisión de segundos.
        if (ims && Math.floor(passTime(data.updated_at) / 1000) <= Math.floor(new Date(ims).getTime() / 1000)) return new Response(null, { status: 304 });
        return pkpassResponse(await makePkpass(serial, data.auth_token, data.snapshot), data.updated_at);
      }

      if (parts[1] === 'log' && req.method === 'POST') {
        console.log('wallet log', JSON.stringify(await req.json().catch(() => ({}))).slice(0, 2000));
        return new Response(null, { status: 200 });
      }
    }

    // ---- Avisar a Apple de los pases que cambiaron (para una tarea programada o prueba manual) ----
    if (parts[0] === 'push' && req.method === 'POST') {
      if ((req.headers.get('authorization') ?? '') !== `Bearer ${SERVICE_KEY}`) return json({ error: 'No autorizado' }, 401);
      const db = admin();
      const { data: regs } = await db.from('wallet_registrations').select('serial');
      const serials = [...new Set((regs ?? []).map((r) => r.serial as string))];
      const stale: string[] = [];
      for (const serial of serials) {
        const { data: before } = await db.from('wallet_passes').select('updated_at').eq('serial', serial).maybeSingle();
        const { data: after } = await db.rpc('wallet_pass_refresh', { p_serial: serial });
        if (after && before && after.updated_at !== before.updated_at) stale.push(serial);
      }
      const result = stale.length ? await pushAll(stale) : { sent: 0, failed: 0 };
      return json({ revisados: serials.length, cambiaron: stale.length, ...result });
    }

    return json({ error: 'No encontrado' }, 404);
  } catch (e) {
    console.error('wallet error', e);
    return json({ error: 'Error inesperado' }, 500);
  }
});
