// Alta de cuentas (panel de comercios y app) sin confirmar el correo antes, y verificación del correo después.
//   - signup: crea la cuenta ya confirmada (la persona entra directo) y le manda un correo para verificar el correo.
//             Si ese correo ya tiene cuenta, no toca nada: responde { exists: true } (el panel lo manda a elegir clave por correo).
//   - verify_code: con la sesión, valida el código de 6 números que llegó al correo (5 intentos, 30 minutos).
//   - verify: marca el correo como verificado con el código del link. No pide sesión (se abre desde el correo).
//   - resend: con la sesión de quien está en el panel, manda otra vez el correo de verificación.
//
// Cuentas del panel (separadas de las de la app: con el mismo correo son dos cuentas y dos contraseñas). En Auth usan
// un correo interno que sale del real (misma fórmula que apps/partner/src/lib/cuenta.ts y la migración 0177) y el real
// queda en app_metadata.correo, que la persona no puede editar.
//   - panel_signup: crea la cuenta del panel.
//   - staff_signup: cajero invitado (el token del correo prueba que el correo es suyo).
//   - reset: manda al correo real el link para elegir la contraseña del panel. Responde siempre igual.
//   - email_code / email_change: con la sesión, cambia el correo del panel confirmando un código en el correo nuevo.
// Secrets: RESEND_API_KEY, EMAIL_FROM, EMAIL_REPLY_TO (los mismos que business-email).

import { createClient } from 'jsr:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function correo(codigo: string) {
  const html = `<!doctype html><html><body style="margin:0;background:#F7F3FC;font-family:Arial,Helvetica,sans-serif;color:#291C47">
<div style="max-width:520px;margin:0 auto;padding:28px 20px">
<img src="https://caminaapp.com/camina-logo.png" width="64" height="64" alt="Camina" style="display:block;border-radius:32px;margin:0 0 18px">
<div style="background:#fff;border:1px solid #E1D2F5;border-radius:16px;padding:22px">
<h1 style="font-size:20px;margin:0 0 12px">Verifica tu correo</h1>
<p style="font-size:14px;line-height:21px;margin:0 0 12px">Escribe este código en Camina (la app o el panel de comercios) para verificar que este correo es tuyo:</p>
<p style="font-size:34px;font-weight:700;letter-spacing:8px;margin:6px 0 12px;color:#241748">${esc(codigo)}</p>
<p style="font-size:13px;line-height:19px;margin:0;color:#7C6A9C">El código dura 30 minutos.</p>
</div>
<p style="font-size:12px;color:#7C6A9C;margin:16px 4px 0">¿Dudas? Escríbenos por WhatsApp al +591 62714286.</p>
</div></body></html>`;
  const text = `Verifica tu correo\n\nEscribe este código en Camina (la app o el panel de comercios) para verificar que este correo es tuyo:\n\n${codigo}\n\nEl código dura 30 minutos.\n\n¿Dudas? Escríbenos por WhatsApp al +591 62714286.`;
  return { html, text };
}

async function correoInterno(correo: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(correo));
  const hex = Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
  return `c.${hex.slice(0, 32)}@panel.caminaapp.com`;
}

const correoDe = (u: { email?: string; app_metadata?: Record<string, unknown> } | null | undefined) =>
  (u?.app_metadata?.correo as string | undefined) || u?.email?.toLowerCase();

async function enviar(to: string, subject: string, html: string, text: string): Promise<boolean> {
  const key = Deno.env.get('RESEND_API_KEY');
  if (!key) return false;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: Deno.env.get('EMAIL_FROM') ?? 'Camina <onboarding@resend.dev>',
      to: [to],
      subject,
      html,
      text,
      reply_to: Deno.env.get('EMAIL_REPLY_TO') ?? 'soporte@caminaapp.com',
    }),
  });
  return res.ok;
}

function correoClave(link: string) {
  const html = `<!doctype html><html><body style="margin:0;background:#F7F3FC;font-family:Arial,Helvetica,sans-serif;color:#291C47">
<div style="max-width:520px;margin:0 auto;padding:28px 20px">
<img src="https://caminaapp.com/camina-logo.png" width="64" height="64" alt="Camina" style="display:block;border-radius:32px;margin:0 0 18px">
<div style="background:#fff;border:1px solid #E1D2F5;border-radius:16px;padding:22px">
<h1 style="font-size:20px;margin:0 0 12px">Tu contraseña del panel</h1>
<p style="font-size:14px;line-height:21px;margin:0 0 14px">Toca el botón para elegir la contraseña de tu panel de comercios. No cambia la contraseña de la app.</p>
<a href="${esc(link)}" style="display:inline-block;background:#241748;color:#7FEDC4;text-decoration:none;font-weight:700;font-size:14px;padding:12px 20px;border-radius:10px">Elegir contraseña</a>
<p style="font-size:13px;line-height:19px;margin:14px 0 0;color:#7C6A9C">El link funciona una sola vez y por poco tiempo. Si no lo pediste, no hagas nada.</p>
</div></div></body></html>`;
  const text = `Tu contraseña del panel\n\nAbre este link para elegir la contraseña de tu panel de comercios (no cambia la de la app):\n\n${link}\n\nSi no lo pediste, no hagas nada.`;
  return { html, text };
}

async function mandar(to: string, codigo: string): Promise<boolean> {
  const key = Deno.env.get('RESEND_API_KEY');
  if (!key) return false;
  const { html, text } = correo(codigo);
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: Deno.env.get('EMAIL_FROM') ?? 'Camina <onboarding@resend.dev>',
      to: [to],
      subject: `${codigo} es tu código para verificar tu correo en Camina`,
      html,
      text,
      reply_to: Deno.env.get('EMAIL_REPLY_TO') ?? 'soporte@caminaapp.com',
    }),
  });
  return res.ok;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  let body: { action?: string; email?: string; password?: string; token?: string; code?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Pedido inválido' }, 400);
  }
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const panelUrl = (Deno.env.get('PANEL_URL') ?? req.headers.get('origin') ?? 'https://caminaapp.com').replace(/\/$/, '');

  async function nuevoCodigo(userId: string, email: string) {
    const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
    const codigo = String(n).padStart(6, '0');
    const { error } = await admin.from('panel_email_verifications').insert({ user_id: userId, email, code: codigo });
    return error ? null : codigo;
  }

  if (body.action === 'signup') {
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';
    if (!EMAIL.test(email)) return json({ error: 'Ese correo no parece válido.' }, 400);
    if (password.length < 8) return json({ error: 'La contraseña tiene que tener al menos 8 caracteres.' }, 400);
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error || !data.user) {
      if (error && /already|registered|exists/i.test(error.message)) return json({ exists: true });
      return json({ error: 'No pudimos crear la cuenta. Intenta de nuevo.' }, 500);
    }
    const codigo = await nuevoCodigo(data.user.id, email);
    const sent = codigo ? await mandar(email, codigo) : false;
    return json({ ok: true, sent });
  }

  // Busca la cuenta del panel de un correo. (generateLink es la forma de buscar por correo con la llave de servicio.)
  async function cuentaPanel(correo: string) {
    const { data } = await admin.auth.admin.generateLink({ type: 'recovery', email: await correoInterno(correo) });
    return data?.user ? { user: data.user, hash: data.properties?.hashed_token } : null;
  }

  // Crea la cuenta del panel. Si el correo interno lo ocupó alguien por fuera (sin la marca del panel), se borra.
  async function crearCuentaPanel(correo: string, password: string) {
    const nueva = async () =>
      admin.auth.admin.createUser({
        email: await correoInterno(correo),
        password,
        email_confirm: true,
        app_metadata: { panel: true, correo },
      });
    let { data, error } = await nueva();
    if (error && /already|registered|exists/i.test(error.message)) {
      const previa = await cuentaPanel(correo);
      if (!previa || previa.user.app_metadata?.panel) return { exists: true as const };
      await admin.auth.admin.deleteUser(previa.user.id);
      ({ data, error } = await nueva());
    }
    if (error || !data.user) return { error: true as const };
    return { user: data.user };
  }

  async function sesion() {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return null;
    const caller = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: authHeader } } });
    const { data } = await caller.auth.getUser();
    return data.user;
  }

  if (body.action === 'panel_signup') {
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';
    if (!EMAIL.test(email)) return json({ error: 'Ese correo no parece válido.' }, 400);
    if (password.length < 8) return json({ error: 'La contraseña tiene que tener al menos 8 caracteres.' }, 400);
    const r = await crearCuentaPanel(email, password);
    if ('exists' in r) return json({ exists: true });
    if ('error' in r) return json({ error: 'No pudimos crear la cuenta. Intenta de nuevo.' }, 500);
    const codigo = await nuevoCodigo(r.user.id, email);
    const sent = codigo ? await mandar(email, codigo) : false;
    return json({ ok: true, sent });
  }

  if (body.action === 'staff_signup') {
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';
    const token = (body.token ?? '').trim();
    if (!email || !UUID.test(token)) return json({ error: 'El link de la invitación no es válido.' });
    if (password.length < 8) return json({ error: 'La contraseña tiene que tener al menos 8 caracteres.' });
    const { data: invite } = await admin.from('business_staff').select('id, email, user_id').eq('id', token).maybeSingle();
    if (!invite || invite.email.toLowerCase() !== email) return json({ error: 'El link de la invitación no es válido.' });
    if (invite.user_id) return json({ exists: true });
    const r = await crearCuentaPanel(email, password);
    if ('error' in r) return json({ error: 'No pudimos crear la cuenta. Intenta de nuevo.' });
    if ('user' in r) return json({ ok: true });
    // Ya tenía cuenta del panel: la invitación prueba que el correo es suyo. Nunca a dueños de comercio ni admins.
    const previa = await cuentaPanel(email);
    if (!previa) return json({ exists: true });
    const { data: dueno } = await admin.from('businesses').select('id').eq('owner_user_id', previa.user.id).limit(1);
    const { data: esAdmin } = await admin.from('app_admins').select('user_id').eq('user_id', previa.user.id).maybeSingle();
    if (dueno?.length || esAdmin) return json({ exists: true });
    await admin.auth.admin.updateUserById(previa.user.id, { password });
    await admin.from('panel_email_verifications').delete().eq('user_id', previa.user.id).is('verified_at', null);
    return json({ ok: true });
  }

  if (body.action === 'reset') {
    const email = (body.email ?? '').trim().toLowerCase();
    if (!EMAIL.test(email)) return json({ ok: true });
    let cuenta = await cuentaPanel(email);
    if (!cuenta) {
      // Cajero invitado que perdió el link: se le crea la cuenta y elige la contraseña desde este correo.
      const { data: invitado } = await admin.from('business_staff').select('id').eq('email', email).is('user_id', null).limit(1);
      if (invitado?.length) {
        await crearCuentaPanel(email, crypto.randomUUID());
        cuenta = await cuentaPanel(email);
      }
    }
    // Solo a cuentas del panel, y como mucho un correo por minuto.
    const meta = cuenta?.user.app_metadata;
    if (!cuenta?.hash || !meta?.panel || meta.correo !== email) return json({ ok: true });
    if (Date.now() - Number(meta.reset_at ?? 0) < 60_000) return json({ ok: true });
    await admin.auth.admin.updateUserById(cuenta.user.id, { app_metadata: { reset_at: Date.now() } });
    // La dirección del link NO sale del pedido (Origin): si no, cualquiera podría robar el acceso con su propia web.
    const base = (Deno.env.get('PANEL_URL') ?? 'https://caminaapp.com').replace(/\/$/, '');
    const { html, text } = correoClave(`${base}/actualizar-clave?th=${cuenta.hash}`);
    await enviar(email, 'Elige tu contraseña del panel de Camina', html, text);
    return json({ ok: true });
  }

  if (body.action === 'email_code' || body.action === 'email_change') {
    const user = await sesion();
    if (!user?.app_metadata?.panel) return json({ ok: false, error: 'Vuelve a iniciar sesión en el panel.' });
    const email = (body.email ?? '').trim().toLowerCase();
    if (!EMAIL.test(email)) return json({ ok: false, error: 'Ese correo no parece válido.' });

    if (body.action === 'email_code') {
      const { data: ultima } = await admin
        .from('panel_email_verifications')
        .select('created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (ultima && Date.now() - new Date(ultima.created_at).getTime() < 60_000) return json({ ok: false, error: 'Espera un minuto antes de pedir otro código.' });
      const codigo = await nuevoCodigo(user.id, email);
      const sent = codigo ? await mandar(email, codigo) : false;
      return json(sent ? { ok: true } : { ok: false, error: 'No pudimos mandar el código. Intenta de nuevo.' });
    }

    const codigo = (body.code ?? '').replace(/\D/g, '');
    const { data: fila } = await admin
      .from('panel_email_verifications')
      .select('token, code, attempts, created_at')
      .eq('user_id', user.id)
      .eq('email', email)
      .is('verified_at', null)
      .not('code', 'is', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!fila || Date.now() - new Date(fila.created_at).getTime() > 30 * 60_000) return json({ ok: false, error: 'El código venció. Pide uno nuevo.' });
    if (fila.attempts >= 5) return json({ ok: false, error: 'Demasiados intentos. Pide un código nuevo.' });
    if (fila.code !== codigo) {
      await admin.from('panel_email_verifications').update({ attempts: fila.attempts + 1 }).eq('token', fila.token);
      return json({ ok: false, error: 'Ese código no es correcto.' });
    }
    const { error } = await admin.auth.admin.updateUserById(user.id, {
      email: await correoInterno(email),
      email_confirm: true,
      app_metadata: { correo: email },
    });
    if (error) return json({ ok: false, error: 'Ese correo ya tiene otra cuenta en el panel.' });
    await admin.from('panel_email_verifications').update({ verified_at: new Date().toISOString() }).eq('token', fila.token);
    return json({ ok: true });
  }

  if (body.action === 'verify') {
    const token = (body.token ?? '').trim();
    if (!UUID.test(token)) return json({ error: 'El link no es válido.' }, 400);
    const { data: fila } = await admin
      .from('panel_email_verifications')
      .select('token, verified_at')
      .eq('token', token)
      .maybeSingle();
    if (!fila) return json({ error: 'El link no es válido o ya venció.' }, 400);
    if (!fila.verified_at) await admin.from('panel_email_verifications').update({ verified_at: new Date().toISOString() }).eq('token', token);
    return json({ ok: true });
  }

  if (body.action === 'verify_code') {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Sin sesión' }, 401);
    const caller = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: authHeader } } });
    const { data } = await caller.auth.getUser();
    const user = data.user;
    const correoReal = correoDe(user);
    if (!user || !correoReal) return json({ error: 'Sesión inválida' }, 401);
    const codigo = (body.code ?? '').replace(/\D/g, '');
    if (codigo.length !== 6) return json({ ok: false, error: 'El código tiene 6 números.' });
    const { data: fila } = await admin
      .from('panel_email_verifications')
      .select('token, code, attempts, created_at, verified_at')
      .eq('user_id', user.id)
      .ilike('email', correoReal)
      .not('code', 'is', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!fila) return json({ ok: false, error: 'Primero pide un código.' });
    if (fila.verified_at) return json({ ok: true });
    if (Date.now() - new Date(fila.created_at).getTime() > 30 * 60_000) return json({ ok: false, error: 'El código venció. Pide uno nuevo.' });
    if (fila.attempts >= 5) return json({ ok: false, error: 'Demasiados intentos. Pide un código nuevo.' });
    if (fila.code !== codigo) {
      await admin.from('panel_email_verifications').update({ attempts: fila.attempts + 1 }).eq('token', fila.token);
      return json({ ok: false, error: 'Ese código no es correcto.' });
    }
    await admin.from('panel_email_verifications').update({ verified_at: new Date().toISOString() }).eq('token', fila.token);
    return json({ ok: true });
  }

  if (body.action === 'resend') {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Sin sesión' }, 401);
    const caller = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: authHeader } } });
    const { data } = await caller.auth.getUser();
    const user = data.user;
    const correoReal = correoDe(user);
    if (!user || !correoReal) return json({ error: 'Sesión inválida' }, 401);
    // Se limita a un correo por minuto por cuenta.
    const { data: ultima } = await admin
      .from('panel_email_verifications')
      .select('created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (ultima && Date.now() - new Date(ultima.created_at).getTime() < 60_000) return json({ ok: true, sent: false, wait: true });
    const codigo = await nuevoCodigo(user.id, correoReal);
    const sent = codigo ? await mandar(correoReal, codigo) : false;
    return json({ ok: true, sent });
  }

  return json({ error: 'Pedido desconocido' }, 400);
});
