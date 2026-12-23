import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

// Las cuentas del panel (comercios, cajeros, partners) están SEPARADAS de las de la app: con el mismo correo son
// dos cuentas distintas, cada una con su contraseña. En Supabase Auth la del panel usa un correo interno que sale
// del correo real (misma fórmula en la función panel-email y en la migración 0177). El correo real queda en
// app_metadata.correo, que la persona no puede editar.
export async function correoInterno(correo: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(correo.trim().toLowerCase()));
  const hex = Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
  return `c.${hex.slice(0, 32)}@panel.caminaapp.com`;
}

export function correoDe(user: { email?: string; app_metadata?: Record<string, unknown> } | null | undefined): string {
  const real = user?.app_metadata?.correo;
  return typeof real === 'string' && real ? real : (user?.email ?? '');
}

// ¿Esta sesión sirve para el panel? Sí si es una cuenta del panel, o una cuenta antigua que todavía tiene algo acá
// (antes de aplicar la migración 0177). Una cuenta de la app sin nada en el panel no entra.
async function sirve(session: Session): Promise<boolean> {
  const user = session.user;
  if (user.app_metadata?.panel) return true;
  if (user.user_metadata?.pending_business || user.user_metadata?.pending_partner) return true;
  const resultados = await Promise.all([
    supabase.from('businesses').select('id').eq('owner_user_id', user.id).limit(1),
    supabase.from('business_staff').select('id').eq('user_id', user.id).limit(1),
    supabase.from('partners').select('id').eq('user_id', user.id).limit(1),
  ]);
  const admin = await supabase.rpc('is_admin');
  // Si la base no responde, no se cierra la sesión de nadie.
  if (resultados.some((r) => r.error) || admin.error) return true;
  return !!admin.data || resultados.some((r) => (r.data?.length ?? 0) > 0);
}

export async function sesionDelPanel(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;
  if (await sirve(data.session)) return data.session;
  await supabase.auth.signOut({ scope: 'local' });
  return null;
}

export async function entrarAlPanel(correo: string, password: string) {
  const real = correo.trim().toLowerCase();
  const propia = await supabase.auth.signInWithPassword({ email: await correoInterno(real), password });
  if (!propia.error) return propia;
  const antigua = await supabase.auth.signInWithPassword({ email: real, password });
  if (antigua.error || !antigua.data.session) return propia;
  if (await sirve(antigua.data.session)) return antigua;
  await supabase.auth.signOut({ scope: 'local' });
  return propia;
}
