import { useEffect, useMemo, useState } from 'react';
import { Image as CachedImage } from 'expo-image';
import { rankLocales } from '@/lib/rank-locales';
import { View, ScrollView } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { router } from 'expo-router';
import { getCachedPosition, loadPositionIfAllowed } from '@/lib/last-position';
import { useColorScheme } from 'nativewind';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { Glass } from '@/components/ui/Glass';
import { EmptyState } from '@/components/ui/EmptyState';
import { GOLD, isFeatured, GoldBadge } from '@/components/ui/Featured';
import { BusinessAvatar } from '@/components/CategoryAvatar';
import { dayLabel, plural } from '@/lib/format';
import { boliviaDay } from '@/lib/bolivia';
import { colors } from '@/theme/tokens';
import { typo } from '@/theme/type';
import type { BenefitWithBusiness } from '@/hooks/useBenefits';
import { useBranches } from '@/hooks/useBranches';
import { atPlace, nearestPlace, placesOf } from '@/lib/branches';
import { StoryRewardButton, type StoryState } from '@/components/story/StoryShare';
import { Coin } from '@/components/ui/Coin';
import { RedemptionDetailSheet, type RedemptionDetail } from '@/components/home/RedemptionDetailSheet';

// ---------------------------------------------------------------------------------------------
// Piezas comunes
// ---------------------------------------------------------------------------------------------

export function SectionHeader({
  title, actionLabel, onAction,
}: { title: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View className="flex-row items-center justify-between px-5 mb-3">
      <Text accessibilityRole="header" className="text-text-light dark:text-text-dark" style={typo.section}>{title}</Text>
      {actionLabel && onAction ? (
        <Press accessibilityRole="button" accessibilityLabel={actionLabel} hitSlop={{ top: 14, bottom: 14, left: 8, right: 8 }} onPress={onAction}>
          <Text className="text-aqua-ink dark:text-aqua text-xs font-semibold">{actionLabel}</Text>
        </Press>
      ) : null}
    </View>
  );
}

function CoinPill({ value, prefix }: { value: number; prefix?: string }) {
  return (
    <View className="flex-row items-center bg-aqua-deep rounded-full self-start" style={{ gap: 4, paddingVertical: 3, paddingLeft: 3, paddingRight: 10 }}>
      <Coin size={18} />
      <Text className="text-white text-[12px] font-bold">{prefix ? `${prefix} ` : ''}{value}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// Ubicación: solo si la persona ya dio permiso (en Inicio nunca se pide por su cuenta).
// ---------------------------------------------------------------------------------------------

function distanceMeters(a: { latitude: number; longitude: number }, lat: number, lng: number) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat - a.latitude);
  const dLng = toRad(lng - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Más de 100 km no es "cerca" (por ejemplo, el teléfono está en otra ciudad): no se muestra la distancia.
const MAX_SHOWN_DISTANCE_M = 100_000;
function formatDistance(m: number) {
  return m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : m < 10_000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 1000)} km`;
}

export function useHomePosition() {
  const [pos, setPos] = useState<{ latitude: number; longitude: number } | null>(() => getCachedPosition());
  useEffect(() => {
    let alive = true;
    // Sin permiso o sin GPS: simplemente no se muestran distancias.
    loadPositionIfAllowed().then((p) => { if (alive && p) setPos(p); });
    return () => { alive = false; };
  }, []);
  return pos;
}

type Business = BenefitWithBusiness['business'];

function distanceTo(pos: { latitude: number; longitude: number } | null, b: Business) {
  return pos && b.lat != null && b.lng != null ? distanceMeters(pos, b.lat, b.lng) : null;
}

const ROW_CONTENT = { paddingHorizontal: 20, gap: 12, paddingTop: 4, paddingBottom: 18 } as const;

// ---------------------------------------------------------------------------------------------
// Locales cerca tuyo
// ---------------------------------------------------------------------------------------------

export function NearbyRow({
  benefits, pos, loading,
}: { benefits: BenefitWithBusiness[]; pos: { latitude: number; longitude: number } | null; loading: boolean }) {
  // Comercios con sucursales: se muestra la sucursal más cercana (dirección y distancia).
  const { data: branchesByBiz } = useBranches();
  const places = useMemo(() => {
    const map = new Map<string, { business: Business; count: number; minCost: number }>();
    for (const b of benefits) {
      const cur = map.get(b.business.id);
      if (cur) {
        cur.count += 1;
        cur.minCost = Math.min(cur.minCost, b.cost_points);
      } else {
        const brs = branchesByBiz?.get(b.business.id);
        const business = brs?.length ? atPlace(b.business, nearestPlace(placesOf(b.business, brs), pos)) : b.business;
        map.set(b.business.id, { business, count: 1, minCost: b.cost_points });
      }
    }
    // Por cercanía; los destacados entre los primeros según qué tan cerca estén (ver rank-locales).
    return rankLocales(
      [...map.values()].map((p) => ({ ...p, distance: distanceTo(pos, p.business) })),
      (p) => p.distance, (p) => isFeatured(p.business), (p) => p.business.name,
    ).slice(0, 10);
  }, [benefits, pos, branchesByBiz]);

  if (places.length === 0) {
    // Mientras cargan los locales se reserva el lugar de la tarjeta (mismo alto): así Retos no salta cuando llegan.
    if (loading) {
      return (
        <View>
          <SectionHeader title="Locales cerca tuyo" />
          <SkeletonGroup style={{ marginBottom: -10 }}>
            <View style={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 18 }}>
              <Glass className="rounded-3xl" style={{ width: 268, padding: 18 }}>
                <View className="flex-row items-center" style={{ gap: 10 }}>
                  <Skeleton width={62} height={62} radius={20} />
                  <View style={{ flex: 1, gap: 8 }}>
                    <Skeleton width="70%" height={16} />
                    <Skeleton width="45%" height={13} />
                  </View>
                </View>
                <Skeleton width="60%" height={14} style={{ marginTop: 14 }} />
                <Skeleton width={96} height={28} radius={14} style={{ marginTop: 10 }} />
              </Glass>
            </View>
          </SkeletonGroup>
        </View>
      );
    }
    return (
      <View>
        <SectionHeader title="Locales cerca tuyo" />
        <Press accessibilityRole="button" onPress={() => router.push('/(tabs)/canjes?view=lista')} className="mx-5">
          <Glass className="rounded-3xl p-4">
            <Text className="text-[13px] font-bold text-text-light dark:text-text-dark mb-1">Descubre premios en tu ciudad</Text>
            <Text className="text-[12px] text-muted-light dark:text-muted-dark">Cerca tuyo todavía no hay locales, pero en tu ciudad hay premios esperándote.</Text>
          </Glass>
        </Press>
      </View>
    );
  }

  return (
    <View>
      <SectionHeader title="Locales cerca tuyo" actionLabel="Ver mapa" onAction={() => router.push('/(tabs)/canjes')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ROW_CONTENT} style={{ marginBottom: -10 }}>
        {places.map((p) => {
          const featured = isFeatured(p.business);
          return (
            <Press
              key={p.business.id}
              accessibilityRole="button"
              accessibilityLabel={`${p.business.name}, ${p.business.category}${featured ? ', destacado' : ''}, ${p.count} ${p.count === 1 ? 'premio' : 'premios'}${p.distance != null && p.distance < MAX_SHOWN_DISTANCE_M ? `, a ${formatDistance(p.distance)}` : ''}, desde ${p.minCost} ${plural(p.minCost, 'Punto', 'Puntos')}`}
              onPress={() => router.push(`/(tabs)/canjes?negocio=${p.business.id}&desde=inicio`)}
              style={{ width: 268 }}
            >
              <Glass
                className="rounded-3xl"
                style={[{ flex: 1, padding: 18 }, featured ? { borderWidth: 2, borderColor: GOLD, shadowColor: GOLD, shadowOpacity: 0.25 } : null]}
              >
                <View className="flex-row items-center" style={{ gap: 10 }}>
                  <BusinessAvatar logoUrl={p.business.logo_url} category={p.business.category} size={62} featured={featured} />
                  <View className="flex-1 min-w-0">
                    <View className="flex-row items-center" style={{ gap: 5 }}>
                      <Text className="text-[16px] font-bold text-text-light dark:text-text-dark shrink" numberOfLines={1}>{p.business.name}</Text>
                      {featured && <GoldBadge size={15} />}
                    </View>
                    <Text className="text-[13px] text-muted-light dark:text-muted-dark" numberOfLines={1}>
                      {p.distance != null && p.distance < MAX_SHOWN_DISTANCE_M ? `${p.business.category} · ${formatDistance(p.distance)}` : p.business.category}
                    </Text>
                  </View>
                </View>
                <Text className="text-[14.5px] font-semibold text-aqua-ink dark:text-mint" style={{ marginTop: 14 }}>
                  {p.count} {p.count === 1 ? 'premio disponible' : 'premios disponibles'}
                </Text>
                <View style={{ marginTop: 10 }}>
                  <CoinPill value={p.minCost} prefix="desde" />
                </View>
              </Glass>
            </Press>
          );
        })}
      </ScrollView>
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// Premios y descuentos: carrusel con los premios de los locales (foto, local, Puntos o % de descuento)
// ---------------------------------------------------------------------------------------------

// Hasta 2 premios por local (para que se vean varios locales) y 12 en total, con lo más cercano primero.
export function pickPrizes(benefits: BenefitWithBusiness[], pos: { latitude: number; longitude: number } | null) {
  const ranked = rankLocales(
    benefits.map((b) => ({ b, distance: distanceTo(pos, b.business) })),
    (x) => x.distance, (x) => isFeatured(x.b.business), (x) => `${x.b.business.name} ${x.b.name}`,
  );
  const perBiz = new Map<string, number>();
  const out: typeof ranked = [];
  for (const x of ranked) {
    const n = perBiz.get(x.b.business_id) ?? 0;
    if (n >= 2) continue;
    perBiz.set(x.b.business_id, n + 1);
    out.push(x);
    if (out.length >= 12) break;
  }
  return out;
}

export function PrizesRow({
  benefits, pos,
}: { benefits: BenefitWithBusiness[]; pos: { latitude: number; longitude: number } | null }) {
  const items = useMemo(() => pickPrizes(benefits, pos), [benefits, pos]);

  if (items.length === 0) return null;
  return (
    <View style={{ marginTop: 6 }}>
      <SectionHeader title="Premios y descuentos" actionLabel="Ver todos" onAction={() => router.push('/(tabs)/canjes?view=lista')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ROW_CONTENT} style={{ marginBottom: -10 }}>
        {items.map(({ b }) => {
          const featured = isFeatured(b.business);
          const pct = b.discount_percent && b.discount_percent > 0 ? Math.round(b.discount_percent) : null;
          return (
            <Press
              key={b.id}
              accessibilityRole="button"
              accessibilityLabel={`${b.name}, ${b.business.name}${pct ? `, ${pct} por ciento de descuento` : ''}, ${b.cost_points} ${plural(b.cost_points, 'Punto', 'Puntos')}`}
              onPress={() => router.push(`/(tabs)/canjes?negocio=${b.business_id}&desde=inicio`)}
              style={{ width: 268 }}
            >
              <Glass
                className="rounded-3xl"
                style={[{ flex: 1, padding: 18 }, featured ? { borderWidth: 2, borderColor: GOLD, shadowColor: GOLD, shadowOpacity: 0.25 } : null]}
              >
                <View className="flex-row items-center" style={{ gap: 10 }}>
                  <View style={{ width: 62, height: 62, borderRadius: 20, overflow: 'hidden', backgroundColor: 'rgba(124,92,255,0.18)' }}>
                    {b.image_url ? (
                      <CachedImage source={{ uri: b.image_url }} cachePolicy="memory-disk" accessibilityIgnoresInvertColors contentFit="cover" style={{ width: '100%', height: '100%' }} />
                    ) : (
                      <BusinessAvatar logoUrl={b.business.logo_url} category={b.business.category} size={62} featured={featured} />
                    )}
                  </View>
                  <View className="flex-1 min-w-0">
                    <Text className="text-[16px] font-bold text-text-light dark:text-text-dark" numberOfLines={2}>{b.name}</Text>
                    <Text className="text-[13px] text-muted-light dark:text-muted-dark" numberOfLines={1}>{b.business.name}</Text>
                  </View>
                </View>
                <View className="flex-row items-center" style={{ marginTop: 14, gap: 8 }}>
                  <CoinPill value={b.cost_points} />
                  {pct ? (
                    <View className="rounded-full" style={{ paddingHorizontal: 10, paddingVertical: 4, backgroundColor: 'rgba(245,198,69,0.18)' }}>
                      <Text className="text-[12px] font-extrabold" style={{ color: '#F5D77A' }}>-{pct}%</Text>
                    </View>
                  ) : null}
                </View>
              </Glass>
            </Press>
          );
        })}
      </ScrollView>
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// Tus canjes
// ---------------------------------------------------------------------------------------------

export type RedemptionRow = {
  id: string;
  status: 'pending' | 'confirmed' | 'expired' | 'cancelled';
  cost_points: number;
  created_at: string;
  confirmed_at?: string | null;
  benefit: { name: string } | null;
  business: { id?: string; name: string; logo_url: string | null; category: string; plan?: string | null; instagram?: string | null } | null;
};

const STATUS_LABEL: Record<RedemptionRow['status'], string> = {
  pending: 'Pendiente', confirmed: 'Canjeado', expired: 'Vencido', cancelled: 'Cancelado',
};

function statusColors(s: RedemptionRow['status'], dark: boolean): { bg: string; fg: string } {
  if (s === 'confirmed') return dark ? { bg: 'rgba(98,240,182,0.16)', fg: colors.mint } : { bg: colors.light.aquaLight, fg: colors.aquaInk };
  if (s === 'pending') return dark ? { bg: 'rgba(242,152,92,0.18)', fg: '#FFB27A' } : { bg: colors.warnLight, fg: colors.warnDeep };
  return dark ? { bg: 'rgba(255,255,255,0.08)', fg: colors.dark.muted } : { bg: colors.light.purpleLight, fg: colors.light.muted };
}

export function MyRedemptionsSection({
  redemptions, loading, storyFor, onStory, limit = 3, title = 'Tus canjes', onSeeAll,
}: {
  // Cuántos se muestran (Inicio: los 3 últimos; pestaña Canjes: todos).
  limit?: number;
  // Título de la sección; null la deja sin título (en Canjes ya lo dice la solapa).
  title?: string | null;
  // En Inicio: "Ver todos" lleva a la solapa Mis canjes.
  onSeeAll?: () => void;
  redemptions: RedemptionRow[] | undefined;
  loading: boolean;
  // Estado de la historia de Instagram de cada canje (null = no corresponde: no confirmado o muy viejo).
  storyFor?: (r: RedemptionRow) => StoryState | null;
  onStory?: (r: RedemptionRow) => void;
}) {
  const dark = useColorScheme().colorScheme === 'dark';
  const [detail, setDetail] = useState<RedemptionDetail | null>(null);
  const list = (redemptions ?? []).slice(0, limit);
  const header = title ? <SectionHeader title={title} actionLabel={onSeeAll && (redemptions ?? []).length > 0 ? 'Ver todos' : undefined} onAction={onSeeAll} /> : null;
  if (loading && !redemptions) {
    return (
      <View>
        {header}
        <SkeletonGroup style={{ marginHorizontal: 20 }}>
          <Glass className="rounded-3xl overflow-hidden" style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Skeleton width={42} height={42} radius={14} />
            <View style={{ flex: 1, gap: 7 }}>
              <Skeleton width="60%" height={14} />
              <Skeleton width="40%" height={12} />
            </View>
            <Skeleton width={70} height={26} radius={13} />
          </Glass>
        </SkeletonGroup>
      </View>
    );
  }
  return (
    <View>
      {header}
      {list.length === 0 ? (
        <View className="mx-5">
          <EmptyState
            mascot="sentado"
            title="Tu primer premio te está esperando"
            text="Cada 1.000 pasos suman un Punto, y con tus Puntos te llevas premios en locales de tu ciudad."
            actionLabel="Ver premios"
            onAction={() => router.push('/(tabs)/canjes')}
          />
        </View>
      ) : (
        <Glass className="rounded-3xl mx-5 overflow-hidden">
          {list.map((r, i) => {
            const c = statusColors(r.status, dark);
            // Día LOCAL del canje (no el de UTC); se recortan los decimales extra por si Hermes no los acepta.
            const when = dayLabel(boliviaDay(new Date(r.created_at.replace(/(\.\d{3})\d+/, '$1'))));
            const story = storyFor?.(r) ?? null;
            return (
              <View key={r.id} className={i > 0 ? 'border-t border-line-light dark:border-line-dark' : ''}>
                <Press
                  accessibilityRole="button"
                  accessibilityLabel={`${r.benefit?.name ?? 'Premio'} en ${r.business?.name ?? 'un comercio'}, ${STATUS_LABEL[r.status]}. Ver detalle`}
                  onPress={() => setDetail(r as unknown as RedemptionDetail)}
                  className="flex-row items-center p-3.5"
                  style={{ gap: 12 }}
                >
                  <BusinessAvatar logoUrl={r.business?.logo_url} category={r.business?.category} size={42} featured={!!r.business && isFeatured(r.business)} />
                  <View className="flex-1 min-w-0">
                    <Text className="text-[13.5px] font-bold text-text-light dark:text-text-dark" numberOfLines={1}>{r.benefit?.name ?? 'Premio'}</Text>
                    <Text className="text-[12px] text-muted-light dark:text-muted-dark" numberOfLines={1}>
                      {r.business?.name ?? 'Comercio'} · {when}
                    </Text>
                  </View>
                  <View className="rounded-full" style={{ backgroundColor: c.bg, paddingHorizontal: 10, paddingVertical: 4 }}>
                    <Text style={{ color: c.fg, fontSize: 12, fontWeight: '700' }}>{STATUS_LABEL[r.status]}</Text>
                  </View>
                </Press>
                {story ? (
                  <View style={{ paddingHorizontal: 14, paddingBottom: 14, marginTop: -4 }}>
                    <StoryRewardButton state={story} onPress={() => onStory?.(r)} />
                  </View>
                ) : null}
              </View>
            );
          })}
        </Glass>
      )}
      <RedemptionDetailSheet
        redemption={detail}
        onClose={() => setDetail(null)}
        onOpenBusiness={(id) => router.push(`/(tabs)/canjes?negocio=${id}&desde=canje`)}
      />
    </View>
  );
}
