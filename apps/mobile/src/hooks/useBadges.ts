import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { decode } from 'base64-arraybuffer';
import { supabase } from '@/lib/supabase';
import { shrinkToBase64 } from '@/lib/avatar';
import { useAuthStore } from '@/store/useAuthStore';

// Insignias (migración 0083). Las insignias de una persona son públicas: las ve cualquiera en su perfil.
export type LocalLevel = 'visitante' | 'habitual' | 'fan';
export type LocalBadgeT = { business_id: string; name: string; logo_url: string | null; category: string | null; points: number; level: LocalLevel };
export type UserBadges = {
  featured: string | null;
  banner_url: string | null;
  routes: { month: string; completed_at: string }[];
  locals: LocalBadgeT[];
  // Podio del ranking global semanal (0139): una por puesto ganado, con cuántas veces y el lunes de la última semana.
  // Falta (undefined) mientras el servidor no tenga la 0139.
  podium?: PodiumBadgeT[];
  // Podio del ranking global del mes (0141): una por mes ganado, la más reciente primero.
  podium_month?: PodiumMonthT[];
  // Insignia Pionero (0152): quienes tenían cuenta antes del lanzamiento oficial (15 dic 2026). null = no la tiene.
  pioneer?: { awarded_at: string } | null;
  // Insignia «Árbol encendido» (0172): su grupo encendió el árbol de Navidad. null = no la tiene.
  tree?: { year: number; group_name: string | null; awarded_at: string } | null;
};
export type PodiumMonthT = { month: string; position: PodiumPos };
export type PodiumPos = 1 | 2 | 3;
export type PodiumBadgeT = { position: PodiumPos; times: number; last_week: string };
// Etiqueta de las insignias del podio (lo pidió Marcos): "Semanal" o "Mensual"; el puesto va en grande adentro y en el color.
export const PODIUM_TAG = { semana: 'Semanal', mes: 'Mensual' } as const;
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
// "16 al 22 nov" a partir del lunes de la semana (fecha sin hora, para que no corra un día por la zona horaria).
export function podiumWeekLabel(monday: string) {
  const [y, m, d] = monday.split('-').map(Number);
  const a = new Date(y, m - 1, d);
  const b = new Date(y, m - 1, d + 6);
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()} al ${b.getDate()} ${MESES_CORTOS[b.getMonth()]}`
    : `${a.getDate()} ${MESES_CORTOS[a.getMonth()]} al ${b.getDate()} ${MESES_CORTOS[b.getMonth()]}`;
}

export const LEVELS: { key: LocalLevel; label: string; from: number }[] = [
  { key: 'visitante', label: 'Visitante', from: 1 },
  { key: 'habitual', label: 'Habitual', from: 10 },
  { key: 'fan', label: 'Fan', from: 20 },
];
export function levelLabel(l: LocalLevel | null | undefined) {
  return LEVELS.find((x) => x.key === l)?.label ?? '';
}
// Cuántos puntos faltan para el siguiente nivel (null si ya es Fan).
export function nextLevel(points: number) {
  const next = LEVELS.find((x) => points < x.from && x.key !== 'visitante');
  return next ? { label: next.label, missing: next.from - points, target: next.from } : null;
}

// Insignias elegidas para el perfil (0088): hasta 5, separadas por coma, en el orden elegido.
export const MAX_PROFILE_BADGES = 5;
export function chosenKeys(featured: string | null | undefined): string[] {
  return (featured ?? '').split(',').map((k) => k.trim()).filter(Boolean);
}
export type ProfileBadge =
  | { kind: 'pionero'; key: 'pionero' }
  | { kind: 'arbol'; key: 'arbol'; year: number; group: string | null }
  | { kind: 'mes'; key: string; podium: PodiumMonthT }
  | { kind: 'podio'; key: string; podium: PodiumBadgeT }
  | { kind: 'ruta'; key: string; month: string }
  | { kind: 'local'; key: string; local: LocalBadgeT };
// Lo que se ve en el perfil: las elegidas (las que todavía existen) o, si no eligió ninguna, primero la de Pionero, las 2 más recientes del
// podio del mes, después las del podio semanal, las 2 rutas más recientes y los locales con más puntos, hasta 5.
// Todas las insignias que tiene la persona, en el orden de siempre (mes, semanal, rutas, locales).
export function allBadges(b: UserBadges | undefined): ProfileBadge[] {
  if (!b) return [];
  return [
    ...(b.pioneer ? [{ kind: 'pionero' as const, key: 'pionero' as const }] : []),
    ...(b.tree ? [{ kind: 'arbol' as const, key: 'arbol' as const, year: b.tree.year, group: b.tree.group_name }] : []),
    ...(b.podium_month ?? []).map((p) => ({ kind: 'mes' as const, key: `mes:${p.month}`, podium: p })),
    ...(b.podium ?? []).map((p) => ({ kind: 'podio' as const, key: `podio:${p.position}`, podium: p })),
    ...(b.routes ?? []).map((r) => ({ kind: 'ruta' as const, key: `ruta:${r.month}`, month: r.month })),
    ...(b.locals ?? []).map((l) => ({ kind: 'local' as const, key: `local:${l.business_id}`, local: l })),
  ];
}
export function profileBadges(b: UserBadges | undefined): ProfileBadge[] {
  if (!b) return [];
  const all = allBadges(b);
  const chosen = chosenKeys(b.featured).map((k) => all.find((x) => x.key === k)).filter((x): x is ProfileBadge => !!x);
  if (chosen.length) return chosen.slice(0, MAX_PROFILE_BADGES);
  // Pionero primero (es la más especial y no se repite), después el podio.
  const months = all.filter((x) => x.kind === 'mes').slice(0, 2);
  const podium = [...all.filter((x) => x.kind === 'pionero' || x.kind === 'arbol'), ...months, ...all.filter((x) => x.kind === 'podio')].slice(0, MAX_PROFILE_BADGES);
  const routes = all.filter((x) => x.kind === 'ruta').slice(0, Math.max(0, Math.min(2, MAX_PROFILE_BADGES - podium.length)));
  const locals = all.filter((x) => x.kind === 'local').slice(0, Math.max(0, MAX_PROFILE_BADGES - podium.length - routes.length));
  return [...podium, ...routes, ...locals];
}

export function useUserBadges(userId?: string | null) {
  return useQuery({
    queryKey: ['badges', userId],
    enabled: !!userId,
    queryFn: async (): Promise<UserBadges> => {
      const { data, error } = await supabase.rpc('user_badges', { p_user: userId });
      if (error) throw error;
      return data as UserBadges;
    },
  });
}

export function useMyBadges() {
  return useUserBadges(useAuthStore((s) => s.session?.user.id));
}

// true cuando el servidor ya tiene la migración 0083 (insignias, foto de banner, fotos de la ruta). Mientras no esté,
// esas opciones no se muestran: así la app se puede publicar antes de aplicar la migración sin que nada falle.
export function useBadgesReady() {
  return useMyBadges().isSuccess;
}

export function useSetFeaturedBadge() {
  const qc = useQueryClient();
  const userId = useAuthStore((s) => s.session?.user.id);
  return useMutation({
    mutationFn: async (badge: string | null) => {
      const { error } = await supabase.rpc('set_featured_badge', { p_badge: badge });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['badges', userId] }),
  });
}

// Solo admin: pone una imagen propia en la insignia de un local (businesses.badge_image_url; el servidor valida que sea admin).
export function useSetBadgeImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { businessId: string; uri: string }): Promise<string> => {
      const data = await shrinkToBase64(v.uri, null, 600);
      if (!data) throw new Error('No pudimos leer la imagen. Elige otra.');
      const path = `${v.businessId}/insignia-${Date.now().toString(36)}.jpg`;
      const { error } = await supabase.storage.from('business-logos').upload(path, decode(data), { contentType: 'image/jpeg', cacheControl: '31536000' });
      if (error) throw error;
      const url = supabase.storage.from('business-logos').getPublicUrl(path).data.publicUrl;
      const { data: rows, error: e2 } = await supabase.from('businesses').update({ badge_image_url: url }).eq('id', v.businessId).select('id');
      if (e2) throw e2;
      if (!rows?.length) throw new Error('No tienes permiso para cambiar esta insignia.');
      return url;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['badges'] }),
  });
}

export function useMyLevel(businessId?: string | null) {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['level', userId, businessId],
    enabled: !!userId && !!businessId,
    queryFn: async (): Promise<{ points: number; level: LocalLevel | null }> => {
      const { data, error } = await supabase.rpc('my_level', { p_business: businessId });
      if (error) throw error;
      return data as { points: number; level: LocalLevel | null };
    },
  });
}

// "Dejar reseña" después de un canje: +1 a tu nivel en ese local (una vez por canje).
export async function rewardReview(redemptionId: string) {
  await supabase.rpc('level_review', { p_redemption: redemptionId });
}

export type MyRoute = {
  month: string;
  completed_at: string | null;
  ticket_no: number | null;
  stops: { business_id: string; name: string; category: string | null; logo_url: string | null; lat: number | null; lng: number | null; visited_at: string | null; photo_path: string | null; photo_key?: string | null }[];
};

export function useMyRoute(month?: string | null) {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['mi-ruta', userId, month],
    enabled: !!userId && !!month,
    // Los enlaces firmados duran una hora: no se piden de nuevo a cada rato (cada enlace nuevo obligaba a bajar la foto otra vez).
    staleTime: 45 * 60_000,
    queryFn: async (): Promise<MyRoute | null> => {
      const { data, error } = await supabase.rpc('my_route', { p_month: month });
      if (error) throw error;
      const r = data as MyRoute | null;
      if (!r) return null;
      // Las fotos están en un bucket privado: se piden enlaces firmados por una hora.
      const paths = r.stops.map((s) => s.photo_path).filter((p): p is string => !!p);
      if (paths.length) {
        const { data: signed } = await supabase.storage.from('route-photos').createSignedUrls(paths, 3600);
        const byPath = new Map((signed ?? []).map((x) => [x.path, x.signedUrl]));
        // photo_key = la ruta del archivo, que no cambia: con ella el teléfono reconoce la foto que ya bajó aunque el enlace sea otro.
        r.stops = r.stops.map((s) => ({ ...s, photo_key: s.photo_path, photo_path: s.photo_path ? byPath.get(s.photo_path) ?? null : null }));
      }
      return r;
    },
  });
}

// Sube la foto de una visita de la Ruta (una por local; la nueva reemplaza a la anterior).
export async function uploadRoutePhoto(userId: string, month: string, businessId: string, uri: string, base64?: string | null) {
  // Achicada a 1280 px antes de subir (una foto del celular pesa varios MB).
  const data = await shrinkToBase64(uri, base64, 1280);
  // Cada foto con su propio nombre: así, al cambiarla, nadie ve la anterior guardada en el teléfono.
  const path = `${userId}/${month}-${businessId}-${Date.now().toString(36)}.jpg`;
  const { error } = await supabase.storage.from('route-photos').upload(path, decode(data), { contentType: 'image/jpeg', upsert: true });
  if (error) throw error;
  const { error: e2 } = await supabase.rpc('set_route_photo', { p_month: month, p_business: businessId, p_path: path });
  if (e2) throw e2;
}

// Cómo fue sumando la persona en un local (cada canje, reseña, historia o visita de la Ruta). Solo las propias:
// la base deja leer únicamente tus filas.
export type LevelEvent = { source: 'canje' | 'visita' | 'resena' | 'historia'; points: number; created_at: string };
export function useLevelHistory(businessId: string | null | undefined, enabled = true) {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['level-history', userId, businessId],
    enabled: !!userId && !!businessId && enabled,
    queryFn: async (): Promise<LevelEvent[]> => {
      const { data, error } = await supabase
        .from('business_level_points')
        .select('source, points, created_at')
        .eq('user_id', userId!)
        .eq('business_id', businessId!)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as LevelEvent[];
    },
  });
}
