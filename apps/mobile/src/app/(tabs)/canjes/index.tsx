import { PullBaifo } from '@/components/ui/PullBaifo';
import { DEFAULT_CITY, cityRegion } from '@/constants/cities';
import { Spinner } from '@/components/ui/Spinner';
import { rankLocales, sinPremiosAlFondo } from '@/lib/rank-locales';
import { CaminaHeart } from '@/components/ui/CaminaHeart';
import { useEffect, useMemo, useRef, useState } from 'react';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { GrowFromCard, type CardOrigin, type GrowHandle } from '@/components/canjes/GrowFromCard';
import { RecycledCard, useCardWindow } from '@/components/canjes/RecycledCard';
import { useColorScheme } from 'nativewind';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState } from '@/components/ui/EmptyState';
import { BenefitDetailOverlay } from '@/components/BenefitDetailOverlay';
import { useNavBarPad } from '@/hooks/useNavBarPad';
import { CatalogSection } from '@/components/CatalogSection';
import { openLink, openWhatsapp } from '@/lib/open-link';
import { View, ScrollView, Modal, PanResponder, Alert, Linking, Platform, RefreshControl, AccessibilityInfo, Image as RNImage, StyleSheet } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { trackBusinessOpen, trackMapPin, trackScreen, type BusinessSource } from '@/lib/analytics';
import * as Location from 'expo-location';
import * as Clipboard from 'expo-clipboard';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';
import { Search, MapPin, X, Gift, Ticket, Instagram, FacebookIcon, TiktokIcon, WhatsappIcon, GlobeIcon, Locate, Navigation, MapIcon, Heart, Star, ChevronDown, ChevronRight, Storefront, Books } from '@/components/icons';
import { useBenefits, useApprovedBusinesses, useBenefitsRemainingToday, useBenefitsRemainingPeriod, useOnlineRedeemed, useMyRedemptions, useRedeemBenefit, useRedeemWithLocalCode, useRegenerateCode, useCancelExpiredRedemption, type BenefitWithBusiness } from '@/hooks/useBenefits';
import { usePointsBalance } from '@/hooks/usePoints';
import { useBranches, useBenefitBranchRules } from '@/hooks/useBranches';
import { placesOf, nearestPlace, atPlace, availabilityAt, MAIN_PLACE, type Place } from '@/lib/branches';
import { BranchSheet } from '@/components/canjes/BranchSheet';
import { PhotoViewer } from '@/components/PhotoViewer';
import { askForReviewOnce } from '@/lib/review';
import { rewardReview } from '@/hooks/useBadges';
import { LevelCard } from '@/components/badges/LevelCard';
import { FollowupQuestion, ReviewStep, StoryStep } from '@/components/story/StoryShare';
import { RedeemedScene, RedeemedStepScreen, type RedeemedInfo } from '@/components/celebrations/RedeemedScene';
import { MainButton } from '@/components/challenge/ChallengeCinematics';
import { useStoryFlow } from '@/components/story/StoryFlow';
import { BellButton } from '@/components/ui/BellButton';
import { useFavorites } from '@/hooks/useFavorites';
import { useAuthStore } from '@/store/useAuthStore';
import { supabase } from '@/lib/supabase';
import { City3D } from '@/components/map3d/City3D';
import { CityTiles, MapCredit } from '@/components/map3d/CityTiles';
import { LiveMap, liveMapReady, type LiveMapRef, type LivePin } from '@/components/map3d/LiveMap';
import { categoryStyle } from '@/components/CategoryAvatar';
import { deltaForZoom, googleCamera, inCity, raised, TILT, zoomForDelta } from '@/components/map3d/camera';
import { CITY_MAP_STYLE, DARK_MAP_STYLE } from '@/constants/map-style';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { BusinessHours, HoursCoverChip, HoursSheet } from '@/components/BusinessHours';
import { shareCoarseLocation } from '@/lib/coarse-location';
import type { Redemption } from '@/lib/database.types';
import { colors } from '@/theme/tokens';
import { HIDDEN_SPINNER, PULL_SCROLL } from '@/store/useRefreshStore';
import { REDEMPTION_CODE_TTL_MINUTES, BUSINESS_REDEMPTION_COOLDOWN_DAYS, DAILY_POINTS_CAP, DEFAULT_DAILY_GOAL, MIN_DAILY_GOAL, POINTS_PER_STEP_UNIT } from '@/constants/business-rules';
import { Glass } from '@/components/ui/Glass';
import { LocalCodeSheet } from '@/components/LocalCodeSheet';
import { RedeemLegendCard } from '@/components/LegendCard';
import { VerifyEmailCard } from '@/components/VerifyEmailCard';
import { useEmailVerified } from '@/hooks/useEmailVerified';
import { SkeletonGroup, SkeletonBusinessCard } from '@/components/ui/Skeleton';
import { typo } from '@/theme/type';
import { comboPrice, bs as bsLabel, BookingTag } from '@/components/BenefitInfo';
import { ScreenTitle } from '@/components/ui/ScreenTitle';
import { GOLD, isFeatured, GoldBadge } from '@/components/ui/Featured';
import { useRedeemCounts } from '@/hooks/useRedeemCounts';
import { useCaminaCard } from '@/hooks/useCaminaCard';
import { useTabBarSpace } from '@/components/ui/GlassTabBar';
import { AvatarImage } from '@/components/ui/AvatarImage';
import { Image as CachedImage } from 'expo-image';
import { MapRevealBox } from '@/components/ui/MapReveal';
import { getCachedPosition, setCachedPosition } from '@/lib/last-position';
import { friendlyError, friendlyServerError } from '@/lib/errors';
import { plural } from '@/lib/format';
import { useThemeColors } from '@/theme/useThemeColors';
import { Coin } from '@/components/ui/Coin';

import { useMapEvents } from '@/hooks/useMapEvents';
import { todaysBoosts, useBoostPlaces } from '@/hooks/useBoosts';
import { EventMarker, BoostMarker, BoostZone, BoostStanding, EventStanding, EventPreviewCard, EVENT_LILAC, boostCenter, boostRing } from '@/components/canjes/MapExtras';
import { BoostSheet } from '@/components/boost/BoostSheet';
import { socialUrl, whatsappUrl, websiteUrl, ONLINE_CHANNEL_LABEL, onlineMessage, onlineContact, dayMonth, isBenefitAvailableNow, benefitConditions, openFullMap, openGoogleMaps, distanceMeters, MAX_SHOWN_DISTANCE_M, formatDistance, safeReviewUrl, useCountdown, businessIcon, spreadPins, glassChip, cardBorder, MapPreviewCard, MapCardMotion, BusinessMarker, CoinPrice, SORT_LABEL, OptionRow, BusinessDescription, BusinessPin, pinSize, type BusinessT, type SortBy } from '@/components/canjes/parts';
import { requestLocationPermission } from '@/lib/location-permission';

// Cuánto descuenta un premio de descuento, corto para la pastilla: "-20%", "-Bs 20" o el detalle que escribió el local.
function discountTag(b: { type?: string | null; discount_percent?: number | string | null; discount_detail?: string | null; combo_price_bs?: number | string | null }): string | null {
  if (b.type !== 'descuento') return null;
  // Combo Camina: la etiqueta es el precio del combo, no un descuento.
  if (b.combo_price_bs != null) return bsLabel(b.combo_price_bs);
  const pct = Number(b.discount_percent);
  if (pct > 0) return `-${Number.isInteger(pct) ? pct : pct.toFixed(1).replace('.', ',')}%`;
  const d = (b.discount_detail ?? '').trim();
  const bs = /(\d+(?:[.,]\d+)?)\s*(bs|bob)\b/i.exec(d) ?? /\bbs\.?\s*(\d+(?:[.,]\d+)?)/i.exec(d);
  if (bs) return `-Bs ${bs[1]}`;
  return d && d.length <= 14 ? d : 'Descuento';
}

// Estado de un premio de la ficha (horario, cupos, sucursal, saldo): lo usan la tarjeta y la hoja del premio.
type PrizeCtx = {
  onlineRedeemed?: ReturnType<typeof useOnlineRedeemed>['data'];
  remainingToday?: ReturnType<typeof useBenefitsRemainingToday>['data'];
  remainingPeriod?: ReturnType<typeof useBenefitsRemainingPeriod>['data'];
  myRedemptions?: ReturnType<typeof useMyRedemptions>['data'];
  branchRules?: ReturnType<typeof useBenefitBranchRules>['data'];
  placeId: string;
  places: Place[];
  cardPrizeId: string | null | undefined;
  balance: number | undefined;
  balanceError: boolean;
  redeemingId: string | null;
  dailyGoal: number | null | undefined;
};
function computePrizeState(b: BenefitWithBusiness, c: PrizeCtx) {
  const available = isBenefitAvailableNow(b);
  // Online: los cupos son totales (no por día). Sin dato todavía, se deja canjear y el servidor valida.
  const isWeb = !!b.online && b.online_channel === 'web';
  const onlineInfo = c.onlineRedeemed?.get(b.id);
  const unlimited = isWeb ? onlineInfo?.codesLeft == null : b.online ? b.online_quota == null : b.daily_quota == null && b.weekly_quota == null && b.monthly_quota == null;
  const remaining = isWeb
    ? (onlineInfo?.codesLeft ?? Infinity)
    : b.online
      ? (b.online_quota == null ? Infinity : Math.max(0, b.online_quota - (onlineInfo?.redeemed ?? 0)))
      // Sin local: el tope más chico entre día, semana y mes es el que manda.
      : Math.min(
          b.daily_quota == null ? Infinity : Math.max(0, b.daily_quota - (c.remainingToday?.get(b.id) ?? 0)),
          b.weekly_quota == null ? Infinity : Math.max(0, b.weekly_quota - (c.remainingPeriod?.get(b.id)?.week ?? 0)),
          b.monthly_quota == null ? Infinity : Math.max(0, b.monthly_quota - (c.remainingPeriod?.get(b.id)?.month ?? 0)),
        );
  // Si ya canjeó este premio online y el código sigue vigente, el botón vuelve a mostrar el código.
  // Con cupón propio de la tienda el canje sale confirmado y el cupón se puede volver a ver durante la espera de 14 días.
  const myPending = b.online
    ? (c.myRedemptions ?? []).find((r) => {
        if (r.benefit_id !== b.id) return false;
        if (isWeb) return r.status === 'confirmed' && Date.now() - new Date(r.created_at.replace(/(\.\d{3})\d+/, '$1')).getTime() < BUSINESS_REDEMPTION_COOLDOWN_DAYS * 86_400_000;
        return r.status === 'pending' && new Date(r.code_expires_at.replace(/(\.\d{3})\d+/, '$1')).getTime() > Date.now();
      })
    : undefined;
  // Premios por sucursal (0134): si el comercio lo eligió solo para algunas sucursales, vale solo ahí,
  // y cada sucursal puede tener sus cupos de hoy. Los online no dependen de la sucursal.
  const atBranch = b.online ? ({ kind: 'all' } as const) : availabilityAt(c.branchRules?.rules.get(b.id), c.placeId, c.places, c.branchRules?.usedToday.get(b.id));
  const notHere = atBranch.kind === 'elsewhere';
  const branchLeft = atBranch.kind === 'here' ? atBranch.remainingToday : null;
  const branchBinds = branchLeft != null && branchLeft <= remaining;
  const left = branchLeft != null ? Math.min(remaining, branchLeft) : remaining;
  const limited = !unlimited || branchLeft != null;
  const outOfStock = limited && left <= 0;
  // Premio de la tarjeta de fidelidad de Camina (el local participa) y, si la persona lo eligió con su tarjeta completa, sale gratis (0 Puntos).
  const freeByCard = c.cardPrizeId === b.id;
  const cost = freeByCard ? 0 : b.cost_points;
  const canAfford = (c.balance ?? 0) >= cost;
  const canRedeem = !!myPending || (canAfford && available && !outOfStock && !notHere);
  const redeeming = c.redeemingId === b.id;
  // Cuánto falta en días, caminando la meta diaria (1 Punto cada 1.000 pasos, hasta el tope del día).
  const missing = Math.max(0, cost - (c.balance ?? 0));
  const perDay = Math.min(Math.max(1, Math.floor(Math.max(c.dailyGoal ?? DEFAULT_DAILY_GOAL, MIN_DAILY_GOAL) / POINTS_PER_STEP_UNIT)), DAILY_POINTS_CAP);
  const daysToAfford = c.balance !== undefined && missing > 0 && available && !outOfStock && !notHere && !myPending ? Math.ceil(missing / perDay) : 0;
  const note = myPending ? null : notHere ? 'No está en esta sucursal' : !available ? 'Fuera de horario' : outOfStock ? (b.online ? 'Sin cupos' : branchBinds ? 'Sin cupones hoy en esta sucursal' : 'Sin cupones hoy') : !canAfford ? (c.balance === undefined ? (c.balanceError ? 'No pudimos ver tus Puntos' : 'Cargando tus Puntos…') : `Te faltan ${cost - (c.balance ?? 0)} ${plural(cost - (c.balance ?? 0), 'Punto', 'Puntos')}`) : null;
  return { available, isWeb, onlineInfo, unlimited, remaining, myPending, atBranch, notHere, branchLeft, branchBinds, left, limited, outOfStock, freeByCard, cost, canAfford, canRedeem, redeeming, missing, perDay, daysToAfford, note };
}

// Lo alto del mapa inclinado se ve más corto: se tiene en cuenta al separar pines encimados.
const MAP_SQUASH = Math.cos((TILT * Math.PI) / 180);

// Alto que ocupa la vista previa de un local en el mapa: el pin elegido queda en lo que se ve por encima.
const MAP_CARD_H = 375;

export default function CanjesScreen() {
  const isDark = useColorScheme().colorScheme === 'dark';
  const { muted, favorite } = useThemeColors();
  const tabSpace = useTabBarSpace();
  const profile = useAuthStore((s) => s.profile);
  const { data: rawBenefits, isLoading, isError, refetch } = useBenefits();
  // Locales aprobados que todavía no cargaron ningún premio: igual salen en la lista y en el mapa.
  const { data: approvedBusinesses } = useApprovedBusinesses();
  const rawSinPremios = useMemo(() => {
    const conPremios = new Set((rawBenefits ?? []).map((b) => b.business.id));
    return (approvedBusinesses ?? []).filter((b) => !conPremios.has(b.id)) as BusinessT[];
  }, [rawBenefits, approvedBusinesses]);
  // Sucursales (0134): un comercio es una sola ficha; cada sucursal es un lugar más (pin propio en el mapa).
  const { data: branchesByBiz } = useBranches();
  const { data: branchRules } = useBenefitBranchRules();
  const { data: remainingToday } = useBenefitsRemainingToday();
  const { data: remainingPeriod } = useBenefitsRemainingPeriod();
  const { data: onlineRedeemed } = useOnlineRedeemed();
  const { data: myRedemptions } = useMyRedemptions();
  const [copiedKey, setCopiedKey] = useState<'code' | 'msg' | null>(null);
  async function copyText(text: string, key: 'code' | 'msg') {
    try {
      await Clipboard.setStringAsync(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 2000);
    } catch {
      Alert.alert('No pudimos copiar', 'Intenta de nuevo.');
    }
  }
  const { data: balance, isError: balanceError } = usePointsBalance();
  // Si el saldo no pudo cargarse se muestra "—": un 0 parecería real.
  const balanceText = balanceError && balance === undefined ? '—' : String(balance ?? 0);
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const redeem = useRedeemBenefit();
  const redeemLocal = useRedeemWithLocalCode();
  const [localCodeFor, setLocalCodeFor] = useState<BenefitWithBusiness | null>(null);
  const emailVerified = useEmailVerified();
  const [verifyGate, setVerifyGate] = useState<BenefitWithBusiness | null>(null);
  const userEmail = useAuthStore((st) => st.session?.user.email);
  const localResult = useRef<{ benefit: BenefitWithBusiness; redemption: Redemption } | null>(null);
  const regenerate = useRegenerateCode();
  const cancelExpired = useCancelExpiredRedemption();

  const [category, setCategory] = useState('Todos');
  // La lista se dibuja de a tandas: con muchos locales, dibujarlos todos de una vez traba la pantalla.
  const PAGE = 15;
  const [shownGroups, setShownGroups] = useState(PAGE);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [categoryDraft, setCategoryDraft] = useState('Todos');
  const [sortOpen, setSortOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortBy>('cerca');
  const [sortDraft, setSortDraft] = useState<SortBy>('cerca');
  const [searchOpen, setSearchOpen] = useState(false);
  const [onlyAfford, setOnlyAfford] = useState(false);
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [onlyFavs, setOnlyFavs] = useState(false);
  // Filtros extra del mapa completo: solo destacados y una categoría.
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [mapCat, setMapCat] = useState<string | null>(null);
  // Eventos y lugares de Pasos dobles (x2) en el mapa. Sus dos filtros muestran solo eso.
  const { data: mapEvents } = useMapEvents();
  const { data: boostPlaces } = useBoostPlaces();
  const [onlyEvents, setOnlyEvents] = useState(false);
  const [onlyBoost, setOnlyBoost] = useState(false);
  const [previewEventId, setPreviewEventId] = useState<string | null>(null);
  const [boostSheetId, setBoostSheetId] = useState<string | null>(null);
  const favorites = useFavorites();
  const { data: redeemCounts } = useRedeemCounts();
  const favIds = favorites.ids;
  const [search, setSearch] = useState('');
  const [showZonePrompt, setShowZonePrompt] = useState(true);
  const [zoneInput, setZoneInput] = useState('');
  const [previewBizId, setPreviewBizId] = useState<string | null>(null);
  // Sucursal del pin tocado (null = la más cercana).
  const [previewPlaceId, setPreviewPlaceId] = useState<string | null>(null);
  const lastPinPress = useRef(0);
  const [mapOpen, setMapOpen] = useState(false);
  // Medición de uso: abrir el mapa completo se cuenta como una pantalla aparte.
  useEffect(() => {
    if (mapOpen) trackScreen('canjes/mapa');
  }, [mapOpen]);
  const [fullMapReady, setFullMapReady] = useState(false);
  // Cerrado el mapa completo, se vuelve a esperar a que el panel termine de abrirse la próxima vez.
  if (!mapOpen && fullMapReady) setFullMapReady(false);
  if (!mapOpen && previewBizId) setPreviewBizId(null);
  if (!mapOpen && previewPlaceId) setPreviewPlaceId(null);
  if (!mapOpen && previewEventId) setPreviewEventId(null);
  if (!mapOpen && boostSheetId) setBoostSheetId(null);
  // Respaldo por si onShow no llega.
  useEffect(() => {
    if (!mapOpen) return;
    const t = setTimeout(() => setFullMapReady(true), 700);
    return () => clearTimeout(t);
  }, [mapOpen]);
  const topInset = useSafeAreaInsets().top;
  const navPad = useNavBarPad();
  const [mapSearch, setMapSearch] = useState('');
  const fullMapRef = useRef<MapView>(null);
  // Mapa 3D en vivo (el de la web). Si no se puede en este teléfono o no carga, queda el de Google.
  const liveMapRef = useRef<LiveMapRef>(null);
  const [liveOk, setLiveOk] = useState(liveMapReady);
  const [profileBusinessId, setProfileBusinessId] = useState<string | null>(null);
  // Desde Inicio: /canjes?negocio=<id> abre directo la ficha de ese local.
  const { negocio, desde } = useLocalSearchParams<{ negocio?: string; desde?: string }>();
  // Medición de uso: cada ficha abierta se cuenta con desde dónde se abrió (lista, mapa, Inicio…).
  function openBusiness(id: string, source: BusinessSource) {
    trackBusinessOpen(id, source);
    setGrowFrom(null);
    setProfileBusinessId(id);
  }
  // Desde la lista, la ficha crece desde la foto de la tarjeta tocada (con "reducir movimiento" o sin foto, sube como siempre).
  const [growFrom, setGrowFrom] = useState<CardOrigin | null>(null);
  const [fichaOpened, setFichaOpened] = useState(false);
  const growRef = useRef<GrowHandle>(null);
  const coverRefs = useRef(new Map<string, View>());
  const cardWindow = useCardWindow();
  const reducedMotion = useReducedMotion();
  function openFromCard(id: string) {
    const cover = reducedMotion ? undefined : coverRefs.current.get(id);
    if (!cover) { openBusiness(id, 'lista'); return; }
    cover.measureInWindow((x, y, width, height) => {
      openBusiness(id, 'lista');
      if (width > 0 && height > 0) setGrowFrom({ x, y, width, height });
    });
  }
  // La ficha se abrió desde otra pantalla (Inicio, Ruta…): al cerrarla se vuelve a esa pantalla, no se queda en Premios.
  const profileFromRoute = useRef<string | null>(null);
  useEffect(() => {
    if (!negocio) return;
    profileFromRoute.current = negocio;
    setGrowFrom(null);
    trackBusinessOpen(negocio, desde === 'inicio' || desde === 'insignia' || desde === 'canje' ? desde : 'otra_pantalla');
    // eslint-disable-next-line react-hooks/set-state-in-effect -- se reinicia el estado al cambiar el dato de entrada (no es un bucle)
    setProfileBusinessId(negocio);
    router.setParams({ negocio: undefined, desde: undefined });
  }, [negocio, desde]);
  const [galleryOpen, setGalleryOpen] = useState(false);
  // En iPhone un panel (Modal) no puede abrirse mientras otro se está cerrando: si se intenta, no aparece
  // y la pantalla queda trabada sin responder. Por eso lo siguiente se abre recién en onDismiss del
  // panel que se cierra (solo existe en iOS); en Android alcanza con esperar la animación.
  const afterMapClose = useRef<(() => void) | null>(null);
  const afterProfileClose = useRef<(() => void) | null>(null);
  const afterCodeClose = useRef<(() => void) | null>(null);
  // isOpen: si el panel ya estaba cerrado (por ejemplo, se cerró mientras se generaba el código) no habrá onDismiss.
  function runAfterClose(slot: { current: (() => void) | null }, isOpen: boolean, next: () => void) {
    if (!isOpen) next();
    else if (Platform.OS === 'ios') {
      slot.current = next;
      // Respaldo por si onDismiss no llega: lo que corra primero vacía el lugar y el otro no hace nada.
      setTimeout(() => slot.current === next && flushAfterClose(slot), 1200);
    } else setTimeout(next, 350);
  }
  function flushAfterClose(slot: { current: (() => void) | null }) {
    const next = slot.current;
    slot.current = null;
    next?.();
  }
  function closeProfile() {
    setGalleryOpen(false);
    setBranchesOpen(false);
    setPlacePick(null);
    setViewerList(null);
    setDetailBenefitId(null);
    setLocalCodeFor(null);
    setProfileBusinessId(null);
    setFichaOpened(false);
  }
  // Cierre con animación: la ficha vuelve a su tarjeta y recién ahí se cierra el panel.
  const leaving = useRef(false);
  function leaveProfile() {
    if (leaving.current) return;
    if (!growRef.current) { exitProfile(); return; }
    leaving.current = true;
    growRef.current.close(() => { leaving.current = false; exitProfile(); });
  }
  // Cierre que pide la persona (X, atrás de Android, deslizar en iPhone): cierra y, si venía de otra pantalla, vuelve a ella.
  function exitProfile() {
    const backToRoute = !!profileBusinessId && profileFromRoute.current === profileBusinessId;
    profileFromRoute.current = null;
    closeProfile();
    if (backToRoute && router.canGoBack()) router.back();
  }
  const [galleryIndex, setGalleryIndex] = useState(0);
  // Lista que se muestra en el visor: por defecto portada + fotos del local; también sirve para los afiches de los premios y el catálogo.
  const [viewerList, setViewerList] = useState<string[] | null>(null);
  const openViewer = (list: string[] | null, i: number) => {
    setViewerList(list);
    setGalleryIndex(Math.max(0, i));
    setGalleryOpen(true);
  };
  const [activeRedemption, setActiveRedemption] = useState<Redemption | null>(null);
  const [activeBenefit, setActiveBenefit] = useState<BenefitWithBusiness | null>(null);
  const { data: caminaCard } = useCaminaCard();
  // Premio gratis de la tarjeta de fidelidad: la tarjeta está completa y la persona ya eligió este premio.
  const cardPrizeId = caminaCard && caminaCard.stamps >= caminaCard.goal ? caminaCard.chosen_benefit_id : null;
  const [bonusById, setBonusById] = useState<Record<string, number>>({});

  // Seguimiento del canje: cuando el comercio confirma el código, se pregunta si compró algo más.
  const activeId = activeRedemption?.id ?? null;
  const [confirmedId, setConfirmedId] = useState<string | null>(null);
  const [answeredId, setAnsweredId] = useState<string | null>(null);
  const [shownId, setShownId] = useState<string | null>(null);
  // El canje con el código del local ya vuelve confirmado: se festeja al instante, sin esperar la primera consulta.
  // (El cupón de la página web también nace confirmado, pero ese se muestra como cupón, no como festejo.)
  const isWebCoupon = !!activeBenefit?.online && activeBenefit.online_channel === 'web';
  const confirmed = !!activeId && (confirmedId === activeId || (activeRedemption?.status === 'confirmed' && !isWebCoupon));
  const answered = !!activeId && answeredId === activeId;
  // Al cerrar un canje confirmado se refrescan las insignias: si subiste de nivel en el local, aparece el festejo
  // (después del canje, para no taparlo).
  const lastConfirmedRef = useRef<string | null>(null);
  useEffect(() => {
    if (activeId && confirmedId === activeId) { lastConfirmedRef.current = activeId; return; }
    if (!activeId && lastConfirmedRef.current) {
      lastConfirmedRef.current = null;
      queryClient.invalidateQueries({ queryKey: ['badges'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    }
  }, [activeId, confirmedId, queryClient]);
  // El final del canje va de a una pantalla: confirmado, compra extra, reseña y historia.
  type Paso = 'ok' | 'resena' | 'historia';
  const [pasoDe, setPasoDe] = useState<{ id: string | null; paso: Paso }>({ id: null, paso: 'ok' });
  const paso: Paso = pasoDe.id === activeId ? pasoDe.paso : 'ok';
  const setPaso = (p: Paso) => setPasoDe({ id: activeId, paso: p });
  // Lo que muestra el festejo del canje confirmado. La hora queda fija la primera vez que se ve.
  const confirmedAt = activeRedemption?.confirmed_at ? new Date(activeRedemption.confirmed_at.replace(/(\.\d{3})\d+/, '$1')) : null;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- la hora se toma de nuevo con cada canje que se abre
  const seenAt = useMemo(() => new Date(), [activeId]);
  const redeemedInfo: RedeemedInfo | null = activeBenefit && activeRedemption
    ? {
        benefitName: activeBenefit.name,
        businessName: activeBenefit.business.name,
        logoUrl: activeBenefit.business.logo_url,
        category: activeBenefit.business.category,
        imageUrl: activeBenefit.image_url,
        cost: activeRedemption.loyalty_free ? 0 : (activeRedemption.cost_points ?? activeBenefit.cost_points),
        at: confirmedAt && !Number.isNaN(confirmedAt.getTime()) ? confirmedAt : seenAt,
        bonus: (activeId && bonusById[activeId]) || activeRedemption.new_place_bonus || null,
      }
    : null;
  useEffect(() => {
    if (!activeId) return;
    const check = async () => {
      const { data } = await supabase.from('redemptions').select('status, new_place_bonus').eq('id', activeId).maybeSingle();
      if (data?.status === 'confirmed') {
        setConfirmedId(activeId);
        if (data.new_place_bonus) setBonusById((m) => ({ ...m, [activeId]: data.new_place_bonus as number }));
        queryClient.invalidateQueries({ queryKey: ['new-place-bonus'] });
        // Los Puntos se descuentan al confirmar el local: se actualiza el saldo y los movimientos.
        for (const key of ['points-balance', 'points-ledger', 'points-expiring-soon', 'redemptions']) queryClient.invalidateQueries({ queryKey: [key] });
        queryClient.invalidateQueries({ queryKey: ['camina-card'] });
      }
    };
    check();
    const t = setInterval(check, 4000);
    return () => clearInterval(t);
  }, [activeId, queryClient]);

  const [watching, setWatching] = useState<{ redemption: Redemption; benefit: BenefitWithBusiness } | null>(null);
  // En iPhone no se pueden abrir dos paneles a la vez: se reabre recién cuando no hay otro a la vista.
  const otherPanelOpen = useRef(false);
  useEffect(() => {
    otherPanelOpen.current = !!activeRedemption || mapOpen || !!profileBusinessId || galleryOpen;
  }, [activeRedemption, mapOpen, profileBusinessId, galleryOpen]);
  useEffect(() => {
    if (!watching) return;
    const { redemption, benefit } = watching;
    // Se deja de mirar cuando el código vence (más el margen de 1 hora en que el local todavía puede confirmarlo).
    const until = new Date(redemption.code_expires_at).getTime() + 60 * 60_000;
    let confirmedNow = false;
    const check = async () => {
      if (Date.now() > until) return setWatching(null);
      if (!confirmedNow) {
        const { data } = await supabase.from('redemptions').select('status').eq('id', redemption.id).maybeSingle();
        if (data && data.status !== 'pending' && data.status !== 'confirmed') return setWatching(null);
        confirmedNow = data?.status === 'confirmed';
      }
      if (confirmedNow && !otherPanelOpen.current) {
        setWatching(null);
        setActiveBenefit(benefit);
        setActiveRedemption(redemption);
      }
    };
    check();
    const t = setInterval(check, 4000);
    return () => clearInterval(t);
  }, [watching]);

  async function answerFollowup(extra: boolean) {
    if (!activeId) return;
    setAnsweredId(activeId);
    await supabase.rpc('answer_redemption_followup', { p_redemption_id: activeId, p_extra: extra });
  }

  const remainingMs = useCountdown(activeRedemption?.code_expires_at ?? null);
  const expired = !!activeRedemption && remainingMs <= 0;
  const ttlMs = REDEMPTION_CODE_TTL_MINUTES * 60_000;

  // Avisos para el lector de pantalla cuando el canje se confirma o el código vence. En Android y web
  // alcanza con la live region de los textos de estado; iOS la ignora y necesita el aviso explícito.
  const expiresAtMs = activeRedemption ? new Date(activeRedemption.code_expires_at).getTime() : 0;
  useEffect(() => {
    if (confirmed && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility('¡Canje confirmado!');
  }, [confirmed]);
  useEffect(() => {
    // La cuenta regresiva arranca en 0 antes de su primer tick: se confirma con la hora real para no avisar de más.
    // Si el canje ya se confirmó, el vencimiento no importa (la pantalla muestra la confirmación).
    if (expired && !confirmed && Platform.OS === 'ios' && expiresAtMs <= Date.now()) AccessibilityInfo.announceForAccessibility('Código vencido');
  }, [expired, confirmed, expiresAtMs]);

  // El mapa se centra en la ubicación real del usuario (Camina no es solo de
  // Tarija), con Tarija de respaldo si no da permiso o falla el GPS.
  // Si Inicio ya tiene la ubicación, Canjes abre directo ordenado por cercanía (sin reacomodar la lista al llegar el GPS).
  const [baseRegion, setMapRegion] = useState<ReturnType<typeof cityRegion> | null>(() => {
    const c = getCachedPosition();
    return c ? { latitude: c.latitude, longitude: c.longitude, latitudeDelta: 0.045, longitudeDelta: 0.045 } : null;
  });
  const [hasGps, setHasGps] = useState(() => !!getCachedPosition());
  useEffect(() => {
    (async () => {
      try {
        const { status } = await requestLocationPermission();
        if (status !== 'granted') {
          setHasGps(false);
          setMapRegion(cityRegion(useAuthStore.getState().profile?.city));
          return;
        }
        const set = (p: { latitude: number; longitude: number }) => {
          setCachedPosition(p);
          setHasGps(true);
          setMapRegion({ latitude: p.latitude, longitude: p.longitude, latitudeDelta: 0.045, longitudeDelta: 0.045 });
        };
        let start = getCachedPosition();
        if (!start) {
          // Primero la última posición del teléfono (al instante); después la lectura precisa.
          const last = await Location.getLastKnownPositionAsync().catch(() => null);
          if (last) { start = last.coords; set(start); }
        }
        const position = await Location.getCurrentPositionAsync({});
        shareCoarseLocation();
        // Solo se reordena si la persona se movió de verdad (más de 400 m): evita el salto de la lista por unos metros.
        if (!start || distanceMeters(start, position.coords.latitude, position.coords.longitude) > 400) set(position.coords);
      } catch {
        if (!getCachedPosition()) setMapRegion(cityRegion(useAuthStore.getState().profile?.city));
      }
    })();
  }, []);

  // Lugares de cada comercio (principal + sucursales), armados con la ubicación original del comercio.
  const rawBizById = useMemo(() => {
    const map = new Map<string, BusinessT>();
    for (const b of rawBenefits ?? []) if (!map.has(b.business.id)) map.set(b.business.id, b.business);
    for (const b of rawSinPremios) if (!map.has(b.id)) map.set(b.id, b);
    return map;
  }, [rawBenefits, rawSinPremios]);
  const placesByBiz = useMemo(() => {
    const map = new Map<string, Place[]>();
    if (!branchesByBiz?.size) return map;
    for (const [id, biz] of rawBizById) {
      const brs = branchesByBiz.get(id);
      if (brs?.length) map.set(id, placesOf(biz, brs));
    }
    return map;
  }, [rawBizById, branchesByBiz]);
  // Los buscadores también encuentran un comercio por el nombre o la dirección de cualquiera de sus sucursales.
  const branchSearch = useMemo(() => {
    const map = new Map<string, string>();
    for (const [id, places] of placesByBiz) map.set(id, places.map((p) => `${p.label} ${p.address ?? ''}`).join(' '));
    return map;
  }, [placesByBiz]);
  // Dónde está la persona (solo con GPS real): para elegir la sucursal más cercana de cada comercio.
  const userPos = useMemo(
    () => (hasGps && baseRegion ? { latitude: baseRegion.latitude, longitude: baseRegion.longitude } : null),
    [hasGps, baseRegion],
  );
  // Cada comercio con sucursales se muestra en la lista, la ficha y "Cómo llegar" con su sucursal más cercana.
  // Los comercios sin sucursales quedan exactamente iguales (mismos objetos).
  const nearestByBiz = useMemo(() => {
    const map = new Map<string, Place>();
    for (const [id, places] of placesByBiz) {
      const p = nearestPlace(places, userPos);
      if (p) map.set(id, p);
    }
    return map;
  }, [placesByBiz, userPos]);
  const benefits = useMemo(() => {
    if (!rawBenefits || nearestByBiz.size === 0) return rawBenefits;
    const seen = new Map<string, BusinessT>();
    return rawBenefits.map((b) => {
      const place = nearestByBiz.get(b.business.id);
      if (!place) return b;
      let biz = seen.get(b.business.id);
      if (!biz) {
        biz = atPlace(b.business, place);
        seen.set(b.business.id, biz);
      }
      return biz === b.business ? b : { ...b, business: biz };
    });
  }, [rawBenefits, nearestByBiz]);
  const sinPremios = useMemo(
    () => (nearestByBiz.size === 0 ? rawSinPremios : rawSinPremios.map((b) => atPlace(b, nearestByBiz.get(b.id) ?? null))),
    [rawSinPremios, nearestByBiz],
  );

  const businessesWithCoords = useMemo(() => {
    const map = new Map<string, BusinessT>();
    for (const b of benefits ?? []) {
      if (b.business.lat != null && b.business.lng != null) map.set(b.business.id, b.business);
    }
    for (const b of sinPremios) {
      if (b.lat != null && b.lng != null) map.set(b.id, b);
    }
    return [...map.values()];
  }, [benefits, sinPremios]);

  // Qué se ve en el mapa: con "Eventos" o "Pasos dobles" prendidos, solo eso; con un filtro de locales, solo locales.
  const anyKindFilter = onlyEvents || onlyBoost;
  function clearBizFilters() {
    setOnlyOpen(false); setOnlyAfford(false); setOnlyFavs(false); setOnlyFeatured(false); setMapCat(null);
  }
  function clearKindFilters() {
    setOnlyEvents(false); setOnlyBoost(false);
  }
  const anyBizFilter = onlyOpen || onlyAfford || onlyFavs || onlyFeatured || !!mapCat;
  const shownEvents = useMemo(() => (anyKindFilter ? (onlyEvents ? mapEvents ?? [] : []) : anyBizFilter ? [] : mapEvents ?? []), [anyKindFilter, anyBizFilter, onlyEvents, mapEvents]);
  const shownBoosts = useMemo(() => { const one = todaysBoosts(boostPlaces ?? []); return anyKindFilter ? (onlyBoost ? one : []) : anyBizFilter ? [] : one; }, [anyKindFilter, anyBizFilter, onlyBoost, boostPlaces]);

  // Filtros rápidos del mapa (Abierto ahora / Te alcanza / Favoritos): los pines siguen los mismos filtros que la lista.
  const mapBusinesses = useMemo(() => {
    if (onlyEvents || onlyBoost) return [];
    if (!onlyOpen && !onlyAfford && !onlyFavs && !onlyFeatured && !mapCat) return businessesWithCoords;
    const byBiz = new Map<string, BenefitWithBusiness[]>();
    for (const b of benefits ?? []) {
      const arr = byBiz.get(b.business.id) ?? [];
      arr.push(b);
      byBiz.set(b.business.id, arr);
    }
    return businessesWithCoords.filter((biz) => {
      const bs = byBiz.get(biz.id) ?? [];
      if (onlyOpen && !bs.some(isBenefitAvailableNow)) return false;
      if (onlyAfford && !bs.some((b) => b.cost_points <= (balance ?? 0))) return false;
      if (onlyFavs && !favIds.includes(biz.id)) return false;
      if (onlyFeatured && !isFeatured(biz)) return false;
      if (mapCat && biz.category !== mapCat) return false;
      return true;
    });
  }, [onlyOpen, onlyAfford, onlyFavs, onlyFeatured, mapCat, onlyEvents, onlyBoost, benefits, businessesWithCoords, balance, favIds]);

  // Sin GPS, el mapa se centra en donde están los comercios (sirve igual para
  // Tarija que para Santa Cruz o La Paz cuando se sumen).
  const mapRegion = useMemo(() => {
    if (hasGps || !businessesWithCoords.length) return baseRegion;
    const lat = businessesWithCoords.reduce((acc, b) => acc + b.lat!, 0) / businessesWithCoords.length;
    const lng = businessesWithCoords.reduce((acc, b) => acc + b.lng!, 0) / businessesWithCoords.length;
    return { latitude: lat, longitude: lng, latitudeDelta: 0.045, longitudeDelta: 0.045 };
  }, [hasGps, businessesWithCoords, baseRegion]);

  // Las fotos (logos, portadas y premios) se bajan de a una cuando se tocan y tardaban en salir:
  // apenas llega la lista se precargan todas en segundo plano, así al abrir un local ya están.
  useEffect(() => {
    const urls = new Set<string>();
    for (const b of benefits ?? []) {
      if (b.business.logo_url) urls.add(b.business.logo_url);
      if (b.business.cover_url) urls.add(b.business.cover_url);
      if (b.image_url) urls.add(b.image_url);
    }
    for (const b of sinPremios) {
      if (b.logo_url) urls.add(b.logo_url);
      if (b.cover_url) urls.add(b.cover_url);
    }
    if (urls.size) CachedImage.prefetch([...urls], 'memory-disk').catch(() => {});
  }, [benefits, sinPremios]);

  // Reparto de pines encimados: la vista previa mide 250 de alto; el mapa completo sigue el zoom actual.
  const [fullMapHeight, setFullMapHeight] = useState(0);
  const [fullDelta, setFullDelta] = useState(0.045);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- se reinicia el estado al cambiar el dato de entrada (no es un bucle)
    if (mapRegion) setFullDelta(mapRegion.latitudeDelta);
  }, [mapRegion]);
  // Un pin por sucursal: los comercios sin sucursales tienen un solo pin con su id (igual que siempre).
  const pinEntries = useMemo(
    () =>
      mapBusinesses.flatMap((b) => {
        const places = placesByBiz.get(b.id);
        const raw = rawBizById.get(b.id);
        if (!places || places.length < 2 || !raw) return [{ key: b.id, bizId: b.id, placeId: null as string | null, business: b }];
        return places.map((p) => ({ key: `${b.id}:${p.id}`, bizId: b.id, placeId: p.id as string | null, business: atPlace(raw, p) }));
      }),
    [mapBusinesses, placesByBiz, rawBizById],
  );
  // Eventos y lugares x2 entran al mismo reparto que los locales (un evento en el local no tapa su pin).
  const pinItems = useMemo(() => [
    ...pinEntries.map((e) => ({ id: e.key, lat: e.business.lat!, lng: e.business.lng! })),
    ...shownEvents.map((e) => ({ id: `ev:${e.id}`, lat: e.lat, lng: e.lng })),
    ...shownBoosts.map((p) => ({ id: `x2:${p.id}`, ...boostCenter(p) })),
  ], [pinEntries, shownEvents, shownBoosts]);
  const mapInCity = !!mapRegion && inCity(mapRegion.latitude, mapRegion.longitude);
  const previewPins = useMemo(() => spreadPins(pinItems, mapRegion?.latitudeDelta ?? 0.045, 250, MAP_SQUASH), [pinItems, mapRegion]);
  const fullPins = useMemo(() => spreadPins(pinItems, fullDelta, fullMapHeight, MAP_SQUASH), [pinItems, fullDelta, fullMapHeight]);
  // Los mismos pines, para el mapa en vivo. El x2 queda en el medio de su zona; los demás se corren si se tocan.
  const livePins = useMemo<LivePin[]>(() => {
    // Clavados en su dirección real. El corrimiento de los que se tocan se calcula una sola vez, para el mapa entero y para
    // bien de cerca: el mapa pasa de uno a otro solo, sin que un pin salte de lugar al terminar de acercarse.
    const h = fullMapHeight || 800;
    const lat0 = mapRegion?.latitude ?? 0;
    const wide = mapRegion?.latitudeDelta ?? 0.045;
    const shifts = [wide, deltaForZoom(18, h, lat0)].map((delta) => ({ perPx: delta / h, spots: spreadPins(pinItems, delta, h, MAP_SQUASH) }));
    const z0 = zoomForDelta(wide, h, lat0);
    const cos = Math.cos((lat0 * Math.PI) / 180);
    const at = (id: string, lat: number, lng: number) => {
      const [lejos, cerca] = shifts.map(({ perPx, spots }): [number, number] => {
        const s = spots.get(id);
        return s ? [Math.round(((s.longitude - lng) * cos) / perPx), Math.round(((lat - s.latitude) * MAP_SQUASH) / perPx)] : [0, 0];
      });
      return { id, lat, lng, lejos, cerca, z0 };
    };
    return [
      ...pinEntries.map((e): LivePin => {
        const featured = isFeatured(e.business);
        return {
          ...at(e.key, e.business.lat!, e.business.lng!), nombre: e.business.name, logo: e.business.logo_url,
          aro: featured ? GOLD : '#ffffff', fondo: categoryStyle(e.business.category).to, lado: pinSize(featured).head,
          sello: featured ? 'oro' : undefined, capa: featured ? 2 : 1,
          on: e.bizId === previewBizId && (!previewPlaceId || e.placeId === previewPlaceId),
        };
      }),
      ...shownEvents.map((e): LivePin => ({ ...at(`ev:${e.id}`, e.lat, e.lng), nombre: e.title, clase: 'evento', aro: '#ffffff', fondo: EVENT_LILAC, lado: 44, capa: 3, on: e.id === previewEventId })),
      ...shownBoosts.map((p): LivePin => ({ id: `x2:${p.id}`, ...boostCenter(p), nombre: p.name, logo: p.logo_url, texto: 'x2', aro: colors.mint, fondo: colors.aquaDeep, lado: 50, sello: p.logo_url ? 'x2' : undefined, capa: 4 })),
    ];
  }, [pinEntries, shownEvents, shownBoosts, pinItems, mapRegion, fullMapHeight, previewBizId, previewPlaceId, previewEventId]);
  const liveZones = useMemo(() => shownBoosts.map(boostRing), [shownBoosts]);

  // "Locales cerca tuyo" abajo del mapa completo: los mismos filtros que los pines, por cercanía y con los destacados
  // entre los primeros según qué tan cerca estén.
  const [sheetOpen, setSheetOpen] = useState(true);
  // Deslizar la hoja: hacia abajo la achica y hacia arriba la vuelve a abrir (no sube más allá de su tamaño).
  const sheetPan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dy) > 8 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderRelease: (_e, g) => {
        if (g.dy > 24) setSheetOpen(false);
        else if (g.dy < -24) setSheetOpen(true);
      },
    }),
  ).current;
  const live = liveOk && mapInCity;
  const nearbyMap = useMemo(() => {
    const minCost = new Map<string, { min: number; n: number }>();
    for (const b of benefits ?? []) {
      const cur = minCost.get(b.business.id);
      minCost.set(b.business.id, { min: Math.min(cur?.min ?? Infinity, b.cost_points), n: (cur?.n ?? 0) + 1 });
    }
    const rows = mapBusinesses.map((b) => ({
      business: b,
      prizes: minCost.get(b.id)?.n ?? 0,
      minCost: minCost.get(b.id)?.min ?? null,
      distance: hasGps && mapRegion ? distanceMeters(mapRegion, b.lat!, b.lng!) : null,
    }));
    return sinPremiosAlFondo(rankLocales(rows, (x) => x.distance, (x) => isFeatured(x.business), (x) => x.business.name), (x) => x.prizes > 0).slice(0, 60);
  }, [mapBusinesses, benefits, hasGps, mapRegion]);

  // Buscador del mapa completo: busca en TODOS los comercios con ubicación (sin filtros de categoría).
  const mapResults = useMemo(() => {
    const q = mapSearch.trim().toLowerCase();
    if (!q) return [];
    return businessesWithCoords
      .filter((b) => (b.name + ' ' + b.category + ' ' + (b.address ?? '') + ' ' + ((b as { keywords?: string[] | null }).keywords ?? []).join(' ') + ' ' + (branchSearch.get(b.id) ?? '')).toLowerCase().includes(q))
      .slice(0, 6);
  }, [mapSearch, businessesWithCoords, branchSearch]);

  // Lo que se está viendo en el mapa completo (para abrir Google Maps en la misma zona).
  const fullCenter = useRef<{ latitude: number; longitude: number; latitudeDelta: number } | null>(null);
  const bottomInset = useSafeAreaInsets().bottom;
  // La cámara viaja inclinada: animateToRegion la volvía a poner derecha y se perdía el 3D.
  function flyTo(latitude: number, longitude: number, latitudeDelta: number) {
    const zoom = zoomForDelta(latitudeDelta, fullMapHeight || 800, latitude);
    (live ? liveMapRef : fullMapRef).current?.animateCamera(googleCamera({ center: { latitude, longitude }, zoom }), { duration: 700 });
  }
  async function centerOnMe() {
    try {
      const { status } = await requestLocationPermission();
      if (status !== 'granted') {
        Alert.alert('Sin acceso a tu ubicación', 'Activa la ubicación para Camina en Ajustes para centrar el mapa en dónde estás.');
        return;
      }
      const last = await Location.getLastKnownPositionAsync();
      const pos = last ?? (await Location.getCurrentPositionAsync({}));
      setHasGps(true);
      flyTo(pos.coords.latitude, pos.coords.longitude, 0.012);
    } catch {
      Alert.alert('No pudimos encontrarte', 'Intenta de nuevo en un momento.');
    }
  }

  function focusBusiness(b: BusinessT) {
    setMapSearch('');
    if (live) liveMapRef.current?.flyTo({ latitude: b.lat!, longitude: b.lng! }, MAP_CARD_H + bottomInset);
    else flyTo(b.lat!, b.lng!, 0.008);
  }

  // Tocar un pin del mapa en vivo: la cámara vuela hasta su puerta y sale la vista previa.
  function openMapPin(id: string) {
    // Tocar otra vez el que ya está abierto no mueve nada.
    if (livePins.some((p) => p.id === id && p.on)) return;
    if (id.startsWith('x2:')) {
      setPreviewBizId(null);
      setPreviewEventId(null);
      setBoostSheetId(id.slice(3));
      return;
    }
    const pin = livePins.find((p) => p.id === id);
    if (pin) liveMapRef.current?.flyTo({ latitude: pin.lat, longitude: pin.lng }, MAP_CARD_H + bottomInset);
    if (id.startsWith('ev:')) {
      setPreviewBizId(null);
      setPreviewEventId(id.slice(3));
      return;
    }
    const entry = pinEntries.find((e) => e.key === id);
    if (!entry) return;
    trackMapPin(entry.bizId);
    setPreviewEventId(null);
    setPreviewBizId(entry.bizId);
    setPreviewPlaceId(entry.placeId);
  }

  const categories = useMemo(() => {
    const set = new Set([...(benefits ?? []).map((b) => b.business.category), ...sinPremios.map((b) => b.category)]);
    return ['Todos', ...set];
  }, [benefits, sinPremios]);

  const chip = (label: string, on: boolean, toggle: () => void, onColor: string = colors.aquaDeep, icon?: React.ReactNode) => (
    <Press
      key={label}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      aria-pressed={on}
      haptic="selection"
      onPress={toggle}
      className="flex-row items-center rounded-full border px-3.5 bg-card-light dark:bg-card-dark border-line-light dark:border-line-dark"
      style={{ gap: 5, minHeight: 40, ...(on ? { backgroundColor: onColor, borderColor: onColor === colors.aquaDeep ? colors.aqua : onColor } : null) }}
    >
      {icon}
      <Text className="text-muted-light dark:text-muted-dark" style={{ fontSize: 12, fontWeight: '600', ...(on ? { color: '#fff' } : null) }}>{label}</Text>
    </Press>
  );
  const quickChips = [
    chip('Abierto ahora', onlyOpen, () => setOnlyOpen((v) => !v)),
    chip('Te alcanza', onlyAfford, () => setOnlyAfford((v) => !v)),
    chip('Favoritos', onlyFavs, () => setOnlyFavs((v) => !v), colors.aquaDeep, <Heart size={12} color={onlyFavs ? '#fff' : muted} fill={onlyFavs ? '#fff' : 'none'} />),
  ];

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const map = new Map<string, { business: BusinessT; benefits: BenefitWithBusiness[] }>();
    for (const b of benefits ?? []) {
      if (category !== 'Todos' && b.business.category !== category) continue;
      if (q && !(b.business.name + ' ' + b.name + ' ' + b.business.category + ' ' + (b.business.address ?? '') + ' ' + ((b.business as { keywords?: string[] | null }).keywords ?? []).join(' ') + ' ' + (branchSearch.get(b.business.id) ?? '')).toLowerCase().includes(q)) continue;
      if (!map.has(b.business.id)) map.set(b.business.id, { business: b.business, benefits: [] });
      map.get(b.business.id)!.benefits.push(b);
    }
    for (const b of sinPremios) {
      if (category !== 'Todos' && b.category !== category) continue;
      if (q && !(b.name + ' ' + b.category + ' ' + (b.address ?? '') + ' ' + ((b as { keywords?: string[] | null }).keywords ?? []).join(' ') + ' ' + (branchSearch.get(b.id) ?? '')).toLowerCase().includes(q)) continue;
      map.set(b.id, { business: b, benefits: [] });
    }
    let list = [...map.values()].map((g) => ({
      ...g,
      openNow: g.benefits.some(isBenefitAvailableNow),
      distance:
        hasGps && mapRegion && g.business.lat != null && g.business.lng != null
          ? distanceMeters(mapRegion, g.business.lat, g.business.lng)
          : null,
    }));
    if (onlyOpen) list = list.filter((g) => g.openNow);
    if (onlyFavs) list = list.filter((g) => favIds.includes(g.business.id));
    // "Te alcanza": el local tiene al menos un premio que se puede pagar con los Puntos de hoy.
    if (onlyAfford) list = list.filter((g) => g.benefits.some((b) => b.cost_points <= (balance ?? 0)));
    // "Más cercanos": por distancia, con los destacados entre los primeros según qué tan cerca estén (cerca 1.º,
    // a media distancia 2.º, lejos 3.º). "Recomendados": destacados primero y después por nombre.
    const conPremios = (g: { benefits: unknown[] }) => g.benefits.length > 0;
    if (sortBy === 'cerca') return sinPremiosAlFondo(rankLocales(list, (g) => g.distance, (g) => isFeatured(g.business), (g) => g.business.name), conPremios);
    list.sort((a, b) => Number(isFeatured(b.business)) - Number(isFeatured(a.business)) || a.business.name.localeCompare(b.business.name));
    return sinPremiosAlFondo(list, conPremios);
  }, [benefits, sinPremios, category, search, onlyOpen, onlyFavs, onlyAfford, balance, sortBy, favIds, hasGps, mapRegion, branchSearch]);
  // La vista previa no depende de los filtros de la lista (categoría, búsqueda): si el pin está en el mapa, la tarjeta tiene que abrirse.
  const previewGroup = useMemo(() => {
    if (!mapOpen || !previewBizId) return null;
    const bs = (benefits ?? []).filter((b) => b.business.id === previewBizId);
    const nearest = bs[0]?.business ?? sinPremios.find((b) => b.id === previewBizId);
    if (!nearest) return null;
    // Pin de una sucursal: la vista previa muestra esa sucursal (dirección y distancia).
    const pinPlace = previewPlaceId ? placesByBiz.get(previewBizId)?.find((p) => p.id === previewPlaceId) : undefined;
    const raw = rawBizById.get(previewBizId);
    const business = pinPlace && raw ? atPlace(raw, pinPlace) : nearest;
    const hasGeo = hasGps && mapRegion && business.lat != null && business.lng != null;
    return {
      business,
      benefits: bs,
      openNow: bs.some(isBenefitAvailableNow),
      distance: hasGeo ? distanceMeters(mapRegion!, business.lat!, business.lng!) : null,
    };
  }, [mapOpen, previewBizId, previewPlaceId, placesByBiz, rawBizById, benefits, sinPremios, hasGps, mapRegion]);

  // Sucursal elegida en la ficha (desde "Seleccionar sucursal" o desde el pin tocado). Sin elegir: la más cercana.
  const [placePick, setPlacePick] = useState<{ biz: string; place: string } | null>(null);
  const [branchesOpen, setBranchesOpen] = useState(false);
  const profilePlaces = useMemo(() => (profileBusinessId ? (placesByBiz.get(profileBusinessId) ?? []) : []), [placesByBiz, profileBusinessId]);
  const pickedPlace = placePick && placePick.biz === profileBusinessId ? profilePlaces.find((p) => p.id === placePick.place) : undefined;
  const profilePlace: Place | null = pickedPlace ?? (profileBusinessId ? (nearestByBiz.get(profileBusinessId) ?? null) : null);
  const profilePlaceId = profilePlace?.id ?? MAIN_PLACE;
  const previewEvent = useMemo(() => (mapOpen && previewEventId ? (mapEvents ?? []).find((e) => e.id === previewEventId) ?? null : null), [mapOpen, previewEventId, mapEvents]);
  const boostSheetPlace = useMemo(() => (mapOpen && boostSheetId ? (boostPlaces ?? []).find((p) => p.id === boostSheetId) ?? null : null), [mapOpen, boostSheetId, boostPlaces]);
  // Hay una tarjeta abierta abajo (local o evento): se esconden la hoja de locales y el botón de centrar.
  const mapCardOpen = !!previewGroup || !!previewEvent;

  const profileGroup = useMemo(() => {
    if (!profileBusinessId) return null;
    // Con una sucursal elegida a mano, la ficha entera (dirección, horario, mapa, código) es la de esa sucursal.
    const raw = pickedPlace ? rawBizById.get(profileBusinessId) : undefined;
    const chosen = raw && pickedPlace ? atPlace(raw, pickedPlace) : null;
    const list = (benefits ?? []).filter((b) => b.business.id === profileBusinessId);
    if (list.length) {
      const business = chosen ?? list[0].business;
      return { business, benefits: chosen ? list.map((b) => ({ ...b, business })) : list };
    }
    const sola = sinPremios.find((b) => b.id === profileBusinessId);
    return sola ? { business: chosen ?? sola, benefits: [] as BenefitWithBusiness[] } : null;
  }, [benefits, sinPremios, profileBusinessId, pickedPlace, rawBizById]);
  // Premios por sucursal: cuántos valen en cada una (solo si el comercio eligió sucursales en algún premio).
  const prizesAtPlace = useMemo(() => {
    if (!profileGroup || profilePlaces.length < 2 || !branchRules?.rules.size) return null;
    const physical = profileGroup.benefits.filter((b) => !b.online);
    if (!physical.some((b) => branchRules.rules.has(b.id))) return null;
    const map = new Map<string, number>();
    for (const p of profilePlaces) {
      map.set(p.id, physical.filter((b) => availabilityAt(branchRules.rules.get(b.id), p.id, profilePlaces).kind !== 'elsewhere').length);
    }
    return map;
  }, [profileGroup, profilePlaces, branchRules]);
  const [hoursOpen, setHoursOpen] = useState(false);
  const LOGO = 96;
  // La X y "N fotos" de la portada: justo debajo de la hora/isla del teléfono (área segura), los dos a la misma altura.
  // Antes iban fijos a 54/58 px, el contador más bajo que la X.
  const coverBtnTop = Math.max(12, topInset - 4);
  const profileDistance =
    profileGroup && hasGps && mapRegion && profileGroup.business.lat != null && profileGroup.business.lng != null
      ? distanceMeters(mapRegion, profileGroup.business.lat, profileGroup.business.lng)
      : null;
  const profileOpenRef = useRef(false);
  useEffect(() => {
    profileOpenRef.current = !!profileGroup;
  }, [profileGroup]);
  const [detailBenefitId, setDetailBenefitId] = useState<string | null>(null);
  const detailBenefit = profileGroup?.benefits.find((x) => x.id === detailBenefitId) ?? null;
  // Lo que necesita computePrizeState de la pantalla (cupos, saldo, sucursal, tarjeta).
  // Se calcula una vez por cambio de datos para todos los premios de la ficha (la tarjeta y la hoja usan lo mismo).
  const redeemingId = redeem.isPending ? (redeem.variables ?? null) : null;
  const dailyGoal = profile?.daily_goal;
  const prizeStates = useMemo(() => {
    const ctx: PrizeCtx = {
      onlineRedeemed, remainingToday, remainingPeriod, myRedemptions, branchRules,
      placeId: profilePlaceId, places: profilePlaces, cardPrizeId, balance, balanceError, redeemingId, dailyGoal,
    };
    return new Map((profileGroup?.benefits ?? []).map((b) => [b.id, computePrizeState(b, ctx)] as const));
  }, [profileGroup, onlineRedeemed, remainingToday, remainingPeriod, myRedemptions, branchRules, profilePlaceId, profilePlaces, cardPrizeId, balance, balanceError, redeemingId, dailyGoal]);
  const detailState = detailBenefit ? prizeStates.get(detailBenefit.id) ?? null : null;
  // Botón "Canjear" de la hoja del premio (o "Ver mi código" si ya tiene uno vigente).
  function redeemFromSheet() {
    if (!detailBenefit || !detailState) return;
    const b = detailBenefit;
    const pending = detailState.myPending;
    if (pending) {
      setDetailBenefitId(null);
      setActiveBenefit(b);
      setActiveRedemption(pending as unknown as Redemption);
      return;
    }
    confirmRedeem(b);
  }
  function openDetailPhoto() {
    if (!detailBenefit?.image_url || !profileGroup) return;
    const fotos = profileGroup.benefits.map((x) => x.image_url).filter(Boolean) as string[];
    openViewer(fotos, fotos.indexOf(detailBenefit.image_url));
  }

  // Portada primero y después las demás fotos del local.
  const galleryPhotos = profileGroup
    ? ([profileGroup.business.cover_url, ...(profileGroup.business.photos ?? [])].filter(Boolean) as string[])
    : [];

  // Se llama desde el botón "Canjear" de la hoja del premio: ahí ya se vieron las condiciones, así que no se vuelve a preguntar.
  function confirmRedeem(benefit: BenefitWithBusiness) {
    // Sin correo verificado no se canjea: primero se pide el código (se puede volver atrás).
    if (!emailVerified.verified && userEmail) {
      setVerifyGate(benefit);
      return;
    }
    // Online: sin "¿Seguro?" (la hoja del premio ya explicó todo y el botón "Canjear" es la confirmación).
    if (benefit.online) {
      handleRedeem(benefit.id, benefit);
      return;
    }
    // Local físico: se pide el código de 4 números que el local le dice a la persona, en una hoja dentro de la ficha
    // (sin salir del local).
    setDetailBenefitId(null);
    setLocalCodeFor(benefit);
  }

  // Devuelve el mensaje de error para la hoja, o null si el canje quedó confirmado.
  async function submitLocalCode(benefit: BenefitWithBusiness, code: string): Promise<string | null> {
    let lat: number | null = null;
    let lng: number | null = null;
    let mocked = false;
    try {
      const { status } = await requestLocationPermission();
      if (status === 'granted') {
        const pos = (await Location.getLastKnownPositionAsync({ maxAge: 60_000 })) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }));
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
        // Solo Android marca ubicación simulada; en iPhone viene vacío.
        mocked = (pos as { mocked?: boolean }).mocked === true;
      }
    } catch {
      // Sin GPS se avisa abajo con "sin_ubicacion".
    }
    try {
      const result = await redeemLocal.mutateAsync({ benefitId: benefit.id, code, lat, lng, mocked });
      if (result.ok) {
        // La hoja muestra "¡Canjeado!" un momento y recién después (onSuccess) se abre el canje confirmado.
        localResult.current = { benefit, redemption: result.redemption };
        return null;
      }
      switch (result.reason) {
        case 'codigo_incorrecto':
          return 'Ese código no es. Revísalo con el local.';
        case 'lejos':
          return `Estás a ${result.distance_m ?? 'más de 300'} m del local. Acércate y vuelve a probar.`;
        case 'gps_falso':
          return 'Tu teléfono dice que la ubicación es simulada. Desactiva la app de ubicación falsa y vuelve a probar.';
        case 'sin_ubicacion':
          return 'Necesitamos tu ubicación para confirmar que estás en el local. Actívala en los ajustes del teléfono.';
        default:
          return 'Este local todavía no puede canjear con código. Escríbenos y lo arreglamos.';
      }
    } catch (e) {
      return friendlyServerError(e, 'No se pudo canjear. Intenta de nuevo.');
    }
  }

  async function handleRedeem(benefitId: string, benefit: BenefitWithBusiness) {
    try {
      const result = await redeem.mutateAsync(benefitId);
      // El código se muestra dentro de la ficha del local (sin salir del local).
      setDetailBenefitId(null);
      setActiveBenefit(benefit);
      setActiveRedemption(result);
    } catch (e) {
      Alert.alert('No se pudo canjear', friendlyServerError(e, 'Intenta de nuevo.'));
    }
  }

  // Si falla (mala señal, por ejemplo) se avisa y el modal queda abierto para reintentar.
  async function handleRegenerate() {
    if (!activeRedemption) return;
    try {
      const result = await regenerate.mutateAsync(activeRedemption.id);
      setActiveRedemption(result);
    } catch (e) {
      Alert.alert('No pudimos generar el código', friendlyError(e, 'Intenta de nuevo en un momento.'));
    }
  }

  async function handleCancelExpired() {
    if (!activeRedemption) return;
    try {
      await cancelExpired.mutateAsync(activeRedemption.id);
      setActiveRedemption(null);
      setActiveBenefit(null);
    } catch (e) {
      Alert.alert('No pudimos cancelar el canje', friendlyError(e, 'Intenta de nuevo en un momento.'));
    }
  }

  async function saveZone(zone: string) {
    if (!profile) return;
    setShowZonePrompt(false);
    await supabase.from('profiles').update({ zone }).eq('id', profile.id);
    await useAuthStore.getState().refreshProfile();
  }

  function closeCode() {
    if (confirmed) askForReviewOnce();
    // "Ya lo mostré" cierra antes de que el local confirme: se sigue mirando ese canje y, cuando el local lo
    // confirma, se vuelve a abrir en "Canje confirmado" (compra extra, reseña en Google y historia).
    else if (activeRedemption && activeBenefit && !expired) setWatching({ redemption: activeRedemption, benefit: activeBenefit });
    setActiveRedemption(null);
    setActiveBenefit(null);
  }

  // Orden: link de reseña que cargó el comercio, Place ID automático (directo a escribir la reseña) y, si no hay ninguno,
  // la ficha del local en Google Maps (búsqueda por nombre y dirección): desde ahí se califica.
  const reviewUrl = (() => {
    const b = activeBenefit?.business;
    if (!b) return null;
    const own = safeReviewUrl(b.google_review_url);
    if (own) return own;
    if (b.google_place_id && /^[\w-]+$/.test(b.google_place_id)) return `https://search.google.com/local/writereview?placeid=${b.google_place_id}`;
    const q = [b.name, b.address, `${b.city ?? DEFAULT_CITY}, Bolivia`].filter(Boolean).join(' ');
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  })();

  // Desde la confirmación del canje: se cierra la hoja del código y arranca la historia de Instagram.
  const story = useStoryFlow();
  function startStoryFromCode() {
    if (!activeRedemption || !activeBenefit) return;
    const target = { redemptionId: activeRedemption.id, businessName: activeBenefit.business.name, benefitName: activeBenefit.name, businessLogo: activeBenefit.business.logo_url, businessInstagram: activeBenefit.business.instagram, costPoints: activeBenefit.cost_points };
    // La hoja para elegir la foto es otro panel: se abre cuando el del código terminó de cerrarse.
    if (profileOpenRef.current) {
      runAfterClose(afterProfileClose, true, () => story.start(target));
      closeProfile();
    } else runAfterClose(afterCodeClose, true, () => story.start(target));
    setActiveRedemption(null);
    setActiveBenefit(null);
  }

  const mm = String(Math.floor(remainingMs / 60000)).padStart(2, '0');
  const ss = String(Math.floor((remainingMs % 60000) / 1000)).padStart(2, '0');

  // Hoja del canje (código, cupón o canje confirmado). Si la ficha del local está abierta se muestra DENTRO de la ficha
  // (no saca a la persona del local); si no, en su propio panel.
  const redemptionBody = activeRedemption ? (
    <>
        {confirmed && redeemedInfo ? (
          // Canje confirmado: hoja con Baifo festejando sobre la ficha del local y, después, los pasos (compra extra, reseña e historia) en la misma hoja.
          paso === 'ok' ? (
            <RedeemedScene
              info={redeemedInfo}
              onClose={closeCode}
              footer={
                answered ? (
                  <MainButton label="Continuar" onPress={() => setPaso(reviewUrl ? 'resena' : 'historia')} />
                ) : (
                  <FollowupQuestion
                    businessName={activeBenefit?.business.name ?? 'el local'}
                    onAnswer={(extra) => {
                      answerFollowup(extra);
                      setPaso(reviewUrl ? 'resena' : 'historia');
                    }}
                  />
                )
              }
            />
          ) : (
            <RedeemedStepScreen info={redeemedInfo} onClose={closeCode}>
              {paso === 'resena' ? (
                <ReviewStep
                  businessName={activeBenefit?.business.name ?? 'el local'}
                  onReview={() => {
                    if (reviewUrl) void openLink(reviewUrl);
                    // +1 a tu nivel en el local (una vez por canje).
                    if (activeRedemption?.id) rewardReview(activeRedemption.id).catch(() => {});
                    setPaso('historia');
                  }}
                  onSkip={() => setPaso('historia')}
                />
              ) : (
                <StoryStep onStory={startStoryFromCode} onSkip={closeCode} businessName={activeBenefit?.business.name} businessInstagram={activeBenefit?.business.instagram} />
              )}
            </RedeemedStepScreen>
          )
        ) : (
        <View className="flex-1 justify-end" style={{ backgroundColor: 'rgba(18,10,30,0.55)' }}>
          <View className="rounded-t-[32px] px-6 pt-3 pb-10 bg-card-light dark:bg-card-dark">
            <View className="w-9 h-1.5 rounded-full bg-line-light dark:bg-line-dark self-center mb-5" />

            <View className="flex-row items-center justify-between gap-2.5 mb-5">
              <View className="flex-row items-center gap-2.5 flex-1">
                {activeBenefit && businessIcon(activeBenefit.business.name, 38, activeBenefit.business.logo_url, activeBenefit.business.category)}
                <View className="flex-1">
                  <Text className="text-[14px] font-bold text-text-light dark:text-text-dark">{activeBenefit?.business.name}</Text>
                  <Text className="text-xs text-muted-light dark:text-muted-dark">{activeBenefit?.name}</Text>
                </View>
              </View>
              {!confirmed && activeBenefit?.business.lat != null && activeBenefit?.business.lng != null ? (
                <Press
                  accessibilityRole="link"
                  hitSlop={8}
                  onPress={() => openFullMap(activeBenefit.business.lat!, activeBenefit.business.lng!, activeBenefit.business.name)}
                  className="flex-row items-center gap-1 bg-purple-light-light dark:bg-purple-light-dark rounded-full px-3 py-1.5"
                >
                  <Locate size={12} color={colors.purple} />
                  <Text className="text-[12px] font-bold text-purple-ink dark:text-purple-soft">Cómo llegar</Text>
                </Press>
              ) : null}
            </View>

            {activeBenefit?.description ? (
              <Text className="text-[13.5px] leading-5 text-muted-light dark:text-muted-dark mb-4">{activeBenefit.description}</Text>
            ) : null}

            {activeBenefit && benefitConditions(activeBenefit).length > 0 && (
              <View className="bg-purple-light-light dark:bg-purple-light-dark rounded-2xl px-4 py-3 mb-4 gap-1">
                {benefitConditions(activeBenefit).map((line) => (
                  <Text key={line} className="text-[12px] font-semibold text-purple-ink dark:text-purple-soft">{line}</Text>
                ))}
              </View>
            )}

            {activeBenefit?.online && activeBenefit.online_channel === 'web' && activeRedemption ? (
              <>
                <View className="bg-bg-light dark:bg-bg-dark rounded-3xl py-6 px-4 items-center mb-4">
                  <Text className="text-[12px] text-muted-light dark:text-muted-dark mb-2 text-center">
                    Tu cupón de {activeBenefit.business.name}
                  </Text>
                  <Text
                    accessibilityLabel={`Cupón ${activeRedemption.code}`}
                    selectable
                    className="text-[28px] font-extrabold tracking-[3px] text-purple text-center"
                  >
                    {activeRedemption.code}
                  </Text>
                  <Press accessibilityRole="button" hitSlop={8} onPress={() => copyText(activeRedemption.code, 'code')} className="mt-2.5 px-3 py-1.5">
                    <Text className="text-[13px] font-bold text-purple-ink dark:text-purple-soft">{copiedKey === 'code' ? '¡Cupón copiado!' : 'Copiar cupón'}</Text>
                  </Press>
                </View>
                <Text className="text-[13px] leading-5 text-muted-light dark:text-muted-dark mb-3">
                  Abre la tienda, arma tu pedido y pega este cupón en el campo cupón antes de pagar. Ya se descontaron tus Puntos.
                </Text>
                {activeBenefit.business.website ? (
                  <Press
                    accessibilityRole="button"
                    onPress={() => Linking.openURL(websiteUrl(activeBenefit.business.website!)).catch(() => Alert.alert('No pudimos abrir la tienda', 'Copia el cupón y entra a su página.'))}
                    className="bg-aqua-deep rounded-2xl py-4 items-center mb-2.5"
                  >
                    <Text className="text-white font-bold text-[15px]">Ir a la tienda</Text>
                  </Press>
                ) : null}
                <Press accessibilityRole="button" onPress={closeCode} className="bg-purple-light-light dark:bg-purple-light-dark rounded-2xl py-3.5 items-center mb-2.5">
                  <Text className="text-purple-ink dark:text-purple-soft font-semibold text-[14px]">Listo</Text>
                </Press>
              </>
            ) : activeBenefit?.online && !expired && activeRedemption ? (
              <>
                <View className="bg-bg-light dark:bg-bg-dark rounded-3xl py-6 px-4 items-center mb-4">
                  <Text className="text-[12px] text-muted-light dark:text-muted-dark mb-2 text-center">
                    Tu código para {activeBenefit.business.name}
                  </Text>
                  <Text
                    accessibilityLabel={`Código ${activeRedemption.code.split('').join(' ')}`}
                    className="text-[34px] font-extrabold tracking-[8px] text-purple"
                  >
                    {activeRedemption.code.slice(0, 3)} {activeRedemption.code.slice(3)}
                  </Text>
                  <Press accessibilityRole="button" hitSlop={8} onPress={() => copyText(activeRedemption.code, 'code')} className="mt-2.5 px-3 py-1.5">
                    <Text className="text-[13px] font-bold text-purple-ink dark:text-purple-soft">{copiedKey === 'code' ? '¡Código copiado!' : 'Copiar código'}</Text>
                  </Press>
                  <Text className="text-[12px] text-muted-light dark:text-muted-dark mt-2 text-center">
                    Vale hasta el {dayMonth(activeRedemption.code_expires_at)}. Tus Puntos se descuentan cuando la tienda lo confirma.
                  </Text>
                </View>
                {(() => {
                  const message = onlineMessage(activeBenefit.name, activeRedemption.code);
                  const contact = onlineContact(activeBenefit.business, activeBenefit.online_channel, message);
                  const via = activeBenefit.online_channel ? ONLINE_CHANNEL_LABEL[activeBenefit.online_channel] : 'sus redes';
                  return (
                    <>
                      <Text className="text-[13px] leading-5 text-muted-light dark:text-muted-dark mb-3">
                        Mándale este código a la tienda por {via} y coordinen el pago y la entrega. Ellos lo confirman cuando lo reciban.
                      </Text>
                      <View className="bg-purple-light-light dark:bg-purple-light-dark rounded-2xl px-4 py-3 mb-3">
                        <Text className="text-[12.5px] leading-[18px] text-purple-ink dark:text-purple-soft">{message.replace(/\*/g, '')}</Text>
                      </View>
                      {contact ? (
                        <Press
                          accessibilityRole="button"
                          onPress={async () => {
                            // Solo WhatsApp acepta el texto ya escrito; en las redes se copia el mensaje para pegarlo en el chat.
                            if (!contact.prefilled) await copyText(message, 'msg');
                            Linking.openURL(contact.url).catch(() => Alert.alert('No pudimos abrir el enlace', 'Copia el mensaje y escríbele a la tienda.'));
                          }}
                          className="bg-aqua-deep rounded-2xl py-4 items-center mb-2.5"
                        >
                          <Text className="text-white font-bold text-[15px]">
                            {contact.prefilled ? 'Escribir por WhatsApp' : `Copiar mensaje y abrir ${via}`}
                          </Text>
                        </Press>
                      ) : null}
                      <Press accessibilityRole="button" onPress={() => copyText(message, 'msg')} className="bg-purple-light-light dark:bg-purple-light-dark rounded-2xl py-3.5 items-center mb-2.5">
                        <Text className="text-purple-ink dark:text-purple-soft font-semibold text-[14px]">{copiedKey === 'msg' ? '¡Mensaje copiado!' : 'Copiar mensaje'}</Text>
                      </Press>
                    </>
                  );
                })()}
              </>
            ) : !expired ? (
              <>
                <View className="bg-bg-light dark:bg-bg-dark rounded-3xl py-6 items-center mb-4">
                  <Text className="text-[12px] text-muted-light dark:text-muted-dark mb-1.5">Muestra este código en el mostrador</Text>
                  <Text className="text-[12px] text-muted-light dark:text-muted-dark mb-2 px-6 text-center">Tus Puntos se descuentan cuando el local lo confirma.</Text>
                  {/* Se lee dígito por dígito, para dictárselo al comercio. */}
                  <Text
                    accessibilityLabel={`Código ${(activeRedemption?.code ?? '').split('').join(' ')}`}
                    className="text-[34px] font-extrabold tracking-[8px] text-purple"
                  >
                    {activeRedemption?.code.slice(0, 3)} {activeRedemption?.code.slice(3)}
                  </Text>
                </View>
                <View className="flex-row items-center justify-center gap-2.5 mb-6">
                  <ProgressRing size={34} strokeWidth={4} progress={remainingMs / ttlMs} progressColor={colors.warn} trackColor={colors.light.line} />
                  <Text className="text-[13px] text-muted-light dark:text-muted-dark">
                    Vence en <Text className="font-bold text-text-light dark:text-text-dark">{mm}:{ss}</Text>
                  </Text>
                </View>
                {/* "Ya lo mostré" no cierra: queda esperando que el local valide y pasa solo a "Canje confirmado". */}
                {shownId === activeId ? (
                  <View accessibilityLiveRegion="polite" className="flex-row items-center justify-center gap-2.5 bg-bg-light dark:bg-bg-dark rounded-2xl py-4 mb-2.5">
                    <Spinner size="small" color={colors.aqua} />
                    <Text className="text-[14px] font-semibold text-text-light dark:text-text-dark">
                      Esperando que {activeBenefit?.business.name ?? 'el local'} lo confirme…
                    </Text>
                  </View>
                ) : (
                  <Press accessibilityRole="button" onPress={() => setShownId(activeId)} className="bg-aqua-deep rounded-2xl py-4 items-center mb-2.5">
                    <Text className="text-white font-bold text-[15px]">Ya lo mostré</Text>
                  </Press>
                )}
              </>
            ) : (
              <>
                <View className="bg-warn-light rounded-3xl py-6 items-center mb-4">
                  <Text accessibilityLiveRegion="polite" className="text-warn-deep font-bold text-base">Código vencido</Text>
                  <Text className="text-[#8A5A2E] text-xs mt-1">
                    {activeBenefit?.online ? 'La tienda no llegó a confirmarlo a tiempo.' : 'No llegaste a mostrarlo a tiempo.'}
                  </Text>
                </View>
                <Press accessibilityRole="button" onPress={handleCancelExpired} disabled={cancelExpired.isPending} className="bg-aqua-deep rounded-2xl py-4 items-center mb-2.5">
                  <Text className="text-white font-bold text-[15px]">Cancelar y recuperar Puntos</Text>
                </Press>
                <Press accessibilityRole="button" onPress={handleRegenerate} disabled={regenerate.isPending} className="bg-purple-light-light dark:bg-purple-light-dark rounded-2xl py-3.5 items-center mb-2.5">
                  <Text className="text-purple-ink dark:text-purple-soft font-semibold text-[14px]">Generar un código nuevo</Text>
                </Press>
              </>
            )}
            <Press accessibilityRole="button" hitSlop={{ top: 6, bottom: 20 }} onPress={closeCode} style={{ marginTop: 14 }}>
              <Text className="text-muted-light dark:text-muted-dark text-[13px] text-center">Cerrar</Text>
            </Press>
          </View>
        </View>
        )}
    </>
  ) : null;

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: tabSpace }}
        showsVerticalScrollIndicator={false}
        {...PULL_SCROLL}
        onScroll={(e) => {
          PULL_SCROLL.onScroll(e);
          // Lista sin fin: al acercarte al final se cargan más locales.
          const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
          cardWindow.onScroll(contentOffset.y, layoutMeasurement.height);
          if (contentOffset.y + layoutMeasurement.height > contentSize.height - 1200) {
            setShownGroups((n) => (n < groups.length ? n + PAGE : n));
          }
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await queryClient.invalidateQueries();
              setRefreshing(false);
            }}
            {...HIDDEN_SPINNER}
          />
        }
      >
      <PullBaifo refreshing={refreshing} />
        {/* Tarjeta de mapa: vista previa que abre el mapa completo */}
        <View style={{ height: 250, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: 'hidden', backgroundColor: '#1d1b2e' }}>
          {/* Un solo mapa de Google vivo a la vez: en iPhone, un mapa tapado por un panel (mapa completo, ficha, fotos)
              sigue dibujando detrás y, con dos o tres a la vez, el mapa a la vista se traba. Tapado, se desmonta. */}
          {mapRegion && mapInCity ? (
            <City3D
              camera={(_w, h) => raised({ center: mapRegion, zoom: zoomForDelta(mapRegion.latitudeDelta * 0.45, h, mapRegion.latitude) }, 14)}
              overlay={(project) => (
                <>
                  {pinEntries.map((e) => {
                    const c = previewPins.get(e.key);
                    return <BusinessPin key={e.key} business={e.business} at={project(c?.latitude ?? e.business.lat!, c?.longitude ?? e.business.lng!)} />;
                  })}
                  {shownBoosts.map((p) => {
                    const c = previewPins.get(`x2:${p.id}`);
                    return <BoostStanding key={`x2${p.id}`} place={p} at={project(c?.latitude ?? p.lat, c?.longitude ?? p.lng)} />;
                  })}
                  {shownEvents.map((e) => {
                    const c = previewPins.get(`ev:${e.id}`);
                    return <EventStanding key={`ev${e.id}`} at={project(c?.latitude ?? e.lat, c?.longitude ?? e.lng)} />;
                  })}
                </>
              )}
            />
          ) : mapRegion && (mapOpen || (profileGroup && fichaOpened)) ? null : mapRegion ? (
            // Tapado con el fondo de la tarjeta hasta que carga: así no se ve blanco al abrir Canjes.
            <MapRevealBox key={`${mapRegion.latitude.toFixed(4)},${mapRegion.longitude.toFixed(4)}`} color="#1d1b2e">{(reveal) => (
            <MapView
              {...reveal}
              provider={PROVIDER_GOOGLE}
              style={{ flex: 1 }}
              initialRegion={mapRegion}
              customMapStyle={DARK_MAP_STYLE}
              scrollEnabled={false}
              zoomEnabled={false}
              pitchEnabled={false}
              rotateEnabled={false}
              toolbarEnabled={false}
            >
              {pinEntries.map((e) => (
                <BusinessMarker key={e.key} business={e.business} coordinate={previewPins.get(e.key)} />
              ))}
              {shownBoosts.map((p) => <BoostZone key={`z${p.id}`} place={p} />)}
              {shownBoosts.map((p) => <BoostMarker key={`x2${p.id}`} place={p} coordinate={previewPins.get(`x2:${p.id}`)} />)}
              {shownEvents.map((e) => <EventMarker key={`ev${e.id}`} event={e} coordinate={previewPins.get(`ev:${e.id}`)} />)}
            </MapView>
            )}</MapRevealBox>
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Spinner color={colors.aqua} accessibilityLabel="Cargando" />
            </View>
          )}

          <View
            pointerEvents="box-none"
            style={{ position: 'absolute', left: 0, right: 0, top: 0, paddingTop: Platform.OS === 'android' ? topInset + 24 : 54, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <Press
              accessibilityRole="button"
              accessibilityLabel={balanceError && balance === undefined ? 'Puntos, ver detalle' : `${balance ?? 0} Puntos, ver detalle`}
              hitSlop={6}
              onPress={() => router.push('/(tabs)/puntos')}
              className="flex-row items-center bg-card-light rounded-full pl-1.5 pr-3"
              style={{ height: 32, gap: 6 }}
            >
              <Coin size={20} />
              <Text style={{ fontWeight: '700', fontSize: 15, color: colors.light.text }}>{balanceText}</Text>
            </Press>
            <View className="flex-row items-center" style={{ gap: 10 }}>
              <BellButton color={colors.light.muted} bg="#fff" />
              <Press
                accessibilityRole="button"
                accessibilityLabel="Tu perfil"
                hitSlop={6}
                onPress={() => router.push('/(tabs)/perfil')}
                className="bg-mint rounded-full items-center justify-center overflow-hidden"
                style={{ width: 32, height: 32 }}
              >
                <AvatarImage
                  uri={profile?.photo_url}
                  style={{ width: '100%', height: '100%' }}
                  fallback={<Text className="text-mint-dark font-bold">{(profile?.full_name || 'C')[0]?.toUpperCase()}</Text>}
                />
              </Press>
            </View>
          </View>

          <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 18, alignItems: 'center' }}>
            <Press
              accessibilityRole="button"
              onPress={() => setMapOpen(true)}
              className="flex-row items-center bg-card-light rounded-full"
              style={{ gap: 8, paddingHorizontal: 18, paddingVertical: 11, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 }}
            >
              <MapIcon size={16} color={colors.aquaDeep} />
              <Text style={{ fontWeight: '700', fontSize: 13.5, color: colors.light.text }}>Explorar el mapa</Text>
            </Press>
          </View>
        </View>

        <View className="px-5 pt-5">
          <View className="flex-row items-center justify-between" style={{ gap: 12 }}>
            <View style={{ flexShrink: 1 }}><ScreenTitle>Premios</ScreenTitle></View>
            {/* Quien acaba de canjear busca su código aquí: atajo a Mis canjes (que también está en Perfil). */}
            <Press
              accessibilityRole="button"
              accessibilityLabel="Mis canjes"
              hitSlop={6}
              onPress={() => router.push('/(tabs)/mis-canjes')}
              className="flex-row items-center bg-card-light dark:bg-card-dark border border-line-light dark:border-line-dark rounded-full"
              style={{ gap: 6, paddingHorizontal: 12, height: 34 }}
            >
              <Ticket size={15} color={isDark ? colors.mint : colors.aquaDeep} />
              <Text className="text-[13px] font-bold text-text-light dark:text-text-dark">Mis canjes</Text>
            </Press>
          </View>
          <Text className="text-muted-light dark:text-muted-dark mb-4" style={typo.body}>{balanceText} {plural(balance ?? 0, 'Punto disponible', 'Puntos disponibles')}</Text>
          <RedeemLegendCard className="mb-3.5" />

          {!profile?.zone && showZonePrompt && (
            <View className="bg-purple-light-light dark:bg-purple-light-dark rounded-2xl p-4 mb-3.5">
              <Text className="text-[13px] font-semibold mb-2.5 text-text-light dark:text-text-dark">¿Desde qué zona caminas?</Text>
              <View className="flex-row items-center gap-2">
                <TextInput
                  value={zoneInput}
                  onChangeText={setZoneInput}
                  accessibilityLabel="¿Desde qué zona caminas?"
                  placeholder="Ej: Equipetrol, Centro, Los Pinos…"
                  placeholderTextColor={muted}
                  className="flex-1 bg-white dark:bg-card-dark rounded-full px-3.5 py-2 text-xs text-text-light dark:text-text-dark"
                  onSubmitEditing={() => zoneInput.trim() && saveZone(zoneInput.trim())}
                  returnKeyType="done"
                />
                <Press
                  accessibilityRole="button"
                  onPress={() => zoneInput.trim() && saveZone(zoneInput.trim())}
                  disabled={!zoneInput.trim()}
                  className="bg-purple-deep rounded-full px-3.5 py-2"
                >
                  <Text className="text-xs font-semibold text-white">Guardar</Text>
                </Press>
              </View>
              {/* hitSlop solo hacia abajo: arriba pisaría la fila del campo y "Guardar". */}
              <Press accessibilityRole="button" hitSlop={{ bottom: 16 }} onPress={() => setShowZonePrompt(false)}>
                <Text className="text-xs text-muted-light dark:text-muted-dark mt-2">Ahora no</Text>
              </Press>
            </View>
          )}

          {/* Como en Pasito: una sola fila de filtros. La lupa abre la búsqueda en el mismo lugar, con atajos debajo. */}
          {searchOpen ? (
            <View className="mb-1">
              <View className="flex-row items-center" style={{ gap: 10 }}>
                <Glass className="flex-1 flex-row items-center gap-2 rounded-2xl px-3.5" style={{ height: 46 }}>
                  <Search size={16} color={muted} />
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    autoFocus
                    returnKeyType="search"
                    accessibilityLabel="Buscar locales por nombre, categoría o dirección"
                    placeholder="Buscar en locales"
                    placeholderTextColor={muted}
                    className="flex-1 text-[14px] text-text-light dark:text-text-dark"
                  />
                </Glass>
                <Press accessibilityRole="button" accessibilityLabel="Cerrar búsqueda" hitSlop={10} onPress={() => { setSearch(''); setSearchOpen(false); }}>
                  <X size={20} color={isDark ? colors.mint : colors.aquaDeep} />
                </Press>
              </View>
              <View className="flex-row mt-3" style={{ gap: 8 }}>
                {quickChips}
              </View>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
              <Press
                accessibilityRole="button"
                accessibilityLabel={search ? `Buscar: ${search}` : 'Buscar locales'}
                haptic="selection"
                onPress={() => setSearchOpen(true)}
                className="items-center justify-center rounded-full border bg-card-light dark:bg-card-dark border-line-light dark:border-line-dark"
                style={{ width: 40, height: 40, ...(search ? { backgroundColor: colors.aquaDeep, borderColor: colors.aqua } : null) }}
              >
                <Search size={16} color={search ? '#fff' : muted} />
              </Press>
              <Press
                accessibilityRole="button"
                accessibilityLabel={`Categoría: ${category}`}
                aria-pressed={category !== 'Todos'}
                haptic="selection"
                onPress={() => { setCategoryDraft(category); setCategoryOpen(true); }}
                className="flex-row items-center rounded-full border px-3.5 bg-card-light dark:bg-card-dark border-line-light dark:border-line-dark"
                style={{ gap: 5, minHeight: 40, ...(category !== 'Todos' ? { backgroundColor: colors.aquaDeep, borderColor: colors.aqua } : null) }}
              >
                <Text className="text-muted-light dark:text-muted-dark" style={{ fontSize: 12, fontWeight: '600', ...(category !== 'Todos' ? { color: '#fff' } : null) }}>{category === 'Todos' ? 'Categoría' : category}</Text>
                <ChevronDown size={12} color={category !== 'Todos' ? '#fff' : muted} />
              </Press>
              <Press
                accessibilityRole="button"
                accessibilityLabel={`Ordenar por: ${SORT_LABEL[sortBy]}`}
                haptic="selection"
                onPress={() => { setSortDraft(sortBy); setSortOpen(true); }}
                className="flex-row items-center rounded-full border px-3.5 bg-card-light dark:bg-card-dark border-line-light dark:border-line-dark"
                style={{ gap: 5, minHeight: 40 }}
              >
                <Text className="text-muted-light dark:text-muted-dark" style={{ fontSize: 12, fontWeight: '600' }}>{SORT_LABEL[sortBy]}</Text>
                <ChevronDown size={12} color={muted} />
              </Press>
              {quickChips}
            </ScrollView>
          )}
        </View>

        <Modal visible={categoryOpen} transparent animationType="slide" onRequestClose={() => setCategoryOpen(false)}>
          <Press accessibilityRole="button" accessibilityLabel="Cerrar categorías" style={{ flex: 1, backgroundColor: 'rgba(20,16,31,0.45)' }} onPress={() => setCategoryOpen(false)} />
          <View style={{ backgroundColor: isDark ? '#1B1530' : '#F4F0FF', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 16, paddingBottom: 32 + navPad, maxHeight: '75%' }}>
            <View className="flex-row items-center justify-between mb-2 mx-1">
              <Text accessibilityRole="header" className="font-bold text-[17px] text-text-light dark:text-text-dark">Categoría</Text>
              <Press accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={10} onPress={() => setCategoryOpen(false)}>
                <X size={20} color={isDark ? colors.mint : colors.aquaDeep} />
              </Press>
            </View>
            <ScrollView>
              {categories.map((c) => (
                <OptionRow key={c} label={c === 'Todos' ? 'Todas' : c} selected={categoryDraft === c} onPress={() => setCategoryDraft(c)} isDark={isDark} />
              ))}
            </ScrollView>
            <View className="flex-row items-center mt-3" style={{ gap: 14 }}>
              <Press accessibilityRole="button" onPress={() => setCategoryDraft('Todos')} className="px-3 py-3">
                <Text className="font-bold text-[14px]" style={{ color: isDark ? colors.mint : colors.aquaInk }}>Limpiar filtros</Text>
              </Press>
              <Press accessibilityRole="button" onPress={() => { setCategory(categoryDraft); setCategoryOpen(false); }} className="flex-1 rounded-2xl items-center py-3.5" style={{ backgroundColor: colors.aquaDeep }}>
                <Text className="text-white font-bold text-[14.5px]">Aplicar</Text>
              </Press>
            </View>
          </View>
        </Modal>

        <Modal visible={sortOpen} transparent animationType="slide" onRequestClose={() => setSortOpen(false)}>
          <Press accessibilityRole="button" accessibilityLabel="Cerrar orden" style={{ flex: 1, backgroundColor: 'rgba(20,16,31,0.45)' }} onPress={() => setSortOpen(false)} />
          <View style={{ backgroundColor: isDark ? '#1B1530' : '#F4F0FF', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 16, paddingBottom: 32 + navPad }}>
            <View className="flex-row items-center justify-between mb-2 mx-1">
              <Text accessibilityRole="header" className="font-bold text-[17px] text-text-light dark:text-text-dark">Ordenar por</Text>
              <Press accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={10} onPress={() => setSortOpen(false)}>
                <X size={20} color={isDark ? colors.mint : colors.aquaDeep} />
              </Press>
            </View>
            {(Object.keys(SORT_LABEL) as SortBy[]).map((k) => (
              <OptionRow key={k} label={SORT_LABEL[k]} selected={sortDraft === k} onPress={() => setSortDraft(k)} isDark={isDark} />
            ))}
            <Press accessibilityRole="button" onPress={() => { setSortBy(sortDraft); setSortOpen(false); }} className="rounded-2xl items-center py-3.5 mt-4" style={{ backgroundColor: colors.aquaDeep }}>
              <Text className="text-white font-bold text-[14.5px]">Aplicar</Text>
            </Press>
          </View>
        </Modal>

        <View className="px-5 pt-4" style={{ gap: 12 }} onLayout={(e) => cardWindow.onListTop(e.nativeEvent.layout.y)}>
          {isLoading && (
            <SkeletonGroup style={{ gap: 12 }}>
              {[0, 1, 2].map((i) => <SkeletonBusinessCard key={i} />)}
            </SkeletonGroup>
          )}

          {isError && !benefits && (
            <EmptyState mascot="confundido"
              title="No pudimos cargar"
              text="Revisa tu conexión e intenta de nuevo."
              actionLabel="Reintentar"
              onAction={() => refetch()}
            />
          )}

          {groups.slice(0, shownGroups).map((g) => {
            const featured = isFeatured(g.business);
            const hasBenefits = g.benefits.length > 0;
            return (
            <RecycledCard key={g.business.id} window={cardWindow.window} render={() => (
            // Capa de afuera: solo la sombra (en iPhone `overflow: hidden` la tapa). Capa de adentro: borde y recorte parejos,
            // así la portada queda cortada por el mismo borde redondeado y el aro dorado se ve entero y prolijo.
            <View
              style={{ borderRadius: 24, shadowColor: featured ? GOLD : colors.light.text, shadowOpacity: featured ? 0.25 : 0.06, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 1 }}
            >
              <View
                className="bg-card-light dark:bg-card-dark border border-line-light dark:border-line-dark"
                style={{ borderRadius: 24, overflow: 'hidden', borderWidth: cardBorder(g.business), ...(featured ? { borderColor: GOLD } : {}) }}
              >
                <Press
                  // En web el corazón de adentro ya es un botón y un <button> no puede ir dentro de otro <button>.
                  accessibilityRole={Platform.OS === 'web' ? undefined : 'button'}
                  accessibilityActions={[{ name: 'favorite', label: favorites.isFavorite(g.business.id) ? 'Quitar de favoritos' : 'Agregar a favoritos' }]}
                  onAccessibilityAction={(e) => {
                    if (e.nativeEvent.actionName === 'favorite') favorites.toggle(g.business.id);
                  }}
                  onPress={() => openFromCard(g.business.id)}
                  style={{ padding: 16, paddingBottom: hasBenefits ? 0 : 16 }}
                >
                  {/* La foto del local manda: si el comercio subió portada, la tarjeta abre con ella. Misma proporción 16:9 que el recorte del panel,
                      así se ve completa y igual que en la vista del comercio. */}
                  {g.business.cover_url ? (
                    // La caja ocupa todo el ancho de la tarjeta (se salta el relleno) y la foto la llena sin franjas.
                    <View
                      collapsable={false}
                      ref={(v) => { if (v) coverRefs.current.set(g.business.id, v); else coverRefs.current.delete(g.business.id); }}
                      style={{ aspectRatio: 16 / 9, marginTop: -16, marginHorizontal: -16, marginBottom: 14, overflow: 'hidden' }}>
                      <CachedImage
                        source={{ uri: g.business.cover_url }}
                        cachePolicy="memory-disk"
                        // Fundido corto: la foto no "aparece de golpe" sobre el fondo de la tarjeta.
                        transition={180}
                        accessibilityIgnoresInvertColors
                        contentFit="cover"
                        // Se agranda un 3 %: algunas fotos subidas traen un borde oscuro de 1-3 px y así no se ve ninguna franja dentro del aro.
                        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, transform: [{ scale: 1.03 }] }}
                      />
                    </View>
                  ) : null}
                  <View className="flex-row items-start" style={{ gap: 14 }}>
                    {businessIcon(g.business.name, 62, g.business.logo_url, g.business.category, featured)}
                    <View className="flex-1">
                      <View className="flex-row items-center" style={{ gap: 6 }}>
                        <Text className="text-[16px] font-bold text-text-light dark:text-text-dark shrink" numberOfLines={1}>{g.business.name}</Text>
                        {featured && <GoldBadge size={18} />}
                      </View>
                      <Text className="text-[12.5px] text-muted-light dark:text-muted-dark mt-0.5">
                        {g.business.category}
                        {(placesByBiz.get(g.business.id)?.length ?? 0) > 1 ? ` · ${placesByBiz.get(g.business.id)!.length} sucursales` : ''}
                      </Text>
                      {g.business.address ? (
                        <View className="flex-row items-center mt-1.5" style={{ gap: 5 }}>
                          <MapPin size={12} color={isDark ? colors.aqua : colors.aquaDeep} />
                          <Text className="flex-1 text-[12px] text-aqua-ink dark:text-aqua" numberOfLines={1}>{g.business.address}</Text>
                        </View>
                      ) : null}
                      <Text className={`text-[12px] font-semibold mt-1 ${g.openNow ? 'text-aqua-ink dark:text-aqua' : 'text-muted-light dark:text-muted-dark'}`}>
                        {g.benefits.length === 0 ? 'Todavía sin premios' : g.openNow ? 'Disponible ahora' : 'Fuera de horario'}
                        {g.distance != null && g.distance < MAX_SHOWN_DISTANCE_M ? ` · ${formatDistance(g.distance)}` : ''}
                      </Text>
                    </View>
                    <View className="items-center" style={{ gap: 10 }}>
                      <Press accessibilityRole="button" accessibilityLabel={favorites.isFavorite(g.business.id) ? 'Quitar de favoritos' : 'Agregar a favoritos'} onPress={() => favorites.toggle(g.business.id)} hitSlop={10}>
                        <Heart size={20} color={favorites.isFavorite(g.business.id) ? favorite : muted} fill={favorites.isFavorite(g.business.id) ? favorite : 'none'} />
                      </Press>
                      <ChevronRight size={18} color={muted} />
                    </View>
                  </View>
                </Press>

                {/* Cada premio en una pastilla con su precio adentro: el canje se hace en la ficha.
                    Va FUERA del toque de la tarjeta para que se pueda deslizar de lado, y llega hasta los bordes de la tarjeta. */}
                {hasBenefits && (
                  <ScrollView
                    horizontal
                    nestedScrollEnabled
                    showsHorizontalScrollIndicator={false}
                    style={{ marginTop: 12 }}
                    contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 16 }}
                  >
                    {g.benefits.map((b) => {
                      // Lo que ya alcanza va con el verde lleno; el resto, en vidrio: se lee igual, pero no compite.
                      const enough = balance === undefined || b.cost_points <= balance;
                      const ink = enough ? 'text-white' : 'text-text-light dark:text-text-dark';
                      return (
                      <Press
                        key={b.id}
                        feedback="none"
                        onPress={() => openFromCard(g.business.id)}
                        accessibilityRole="button"
                        accessibilityLabel={`${b.name}${b.with_purchase ? `, ${b.with_purchase}` : ''}${discountTag(b) ? `, ${discountTag(b)} de descuento` : ''}, ${b.cost_points} ${plural(b.cost_points, 'Punto', 'Puntos')}`}
                        className={`flex-row items-center rounded-full ${enough ? 'bg-aqua-deep' : 'bg-purple-light-light dark:bg-purple-light-dark'}`}
                        style={{ gap: 6, paddingVertical: 5, paddingLeft: 5, paddingRight: discountTag(b) || b.with_purchase ? 5 : 12 }}
                      >
                        <Coin size={20} />
                        <Text className={`text-[13px] font-extrabold ${ink}`}>{b.cost_points}</Text>
                        <Text className={`text-[13px] font-semibold ${ink}`}>{b.name}</Text>
                        {/* Si es un descuento, se dice cuánto: así nadie cree que el premio es gratis. */}
                        {b.with_purchase ? (
                          <View className="rounded-full" style={{ backgroundColor: enough ? 'rgba(255,255,255,0.2)' : isDark ? 'rgba(255,255,255,0.1)' : 'rgba(91,49,163,0.1)', paddingHorizontal: 8, paddingVertical: 2, marginRight: discountTag(b) ? 0 : -7 }}>
                            <Text className={`text-[12px] font-extrabold ${ink}`}>con tu compra</Text>
                          </View>
                        ) : null}
                        {discountTag(b) ? (
                          <View className="rounded-full" style={{ backgroundColor: enough ? 'rgba(255,255,255,0.2)' : isDark ? 'rgba(255,255,255,0.1)' : 'rgba(91,49,163,0.1)', paddingHorizontal: 8, paddingVertical: 2 }}>
                            <Text className={`text-[12px] font-extrabold ${ink}`}>{discountTag(b)}</Text>
                          </View>
                        ) : null}
                      </Press>
                      );
                    })}
                  </ScrollView>
                )}
              </View>
            </View>
            )} />
            );
          })}


          {!isLoading && !isError && groups.length === 0 && (
            <EmptyState
              title="No encontramos comercios aquí"
              text="Prueba con otra categoría o zona. Estamos sumando comercios de tu ciudad todas las semanas: mientras tanto, sigue juntando Puntos."
            />
          )}
        </View>
      </ScrollView>

      {/* Mapa completo */}
      <Modal
        visible={mapOpen}
        animationType="slide"
        onRequestClose={() => setMapOpen(false)}
        onShow={() => setFullMapReady(true)}
        onDismiss={() => flushAfterClose(afterMapClose)}
      >
        <View style={{ flex: 1, backgroundColor: '#1d1b2e' }}>
          {/* El mapa de Google se crea recién cuando el panel terminó de abrirse: creado durante la animación,
              en iPhone a veces quedaba sin responder a los gestos (no se podía mover ni hacer zoom). */}
          {mapRegion && !fullMapReady ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Spinner color={colors.aqua} accessibilityLabel="Cargando el mapa" />
            </View>
          ) : null}
          {mapRegion && fullMapReady && live ? (
            <View style={{ flex: 1 }} onLayout={(e) => setFullMapHeight(e.nativeEvent.layout.height)}>
              <LiveMap
                ref={liveMapRef}
                entrance
                camera={{ center: mapRegion, zoom: zoomForDelta(mapRegion.latitudeDelta, 800, mapRegion.latitude) }}
                pins={livePins}
                zones={liveZones}
                me={hasGps ? mapRegion : null}
                top={110}
                bottom={mapCardOpen ? MAP_CARD_H + bottomInset : nearbyMap.length ? (sheetOpen ? 184 : 64) + bottomInset : 0}
                onPin={openMapPin}
                onTap={() => { setPreviewBizId(null); setPreviewEventId(null); }}
                onMove={(cam) => { fullCenter.current = { ...cam.center, latitudeDelta: deltaForZoom(cam.zoom, fullMapHeight || 800, cam.center.latitude) }; }}
                onFail={() => setLiveOk(false)}
              />
            </View>
          ) : null}
          {mapRegion && fullMapReady && !live && (
            <MapView
              ref={fullMapRef}
              provider={PROVIDER_GOOGLE}
              style={{ flex: 1 }}
              // Distinto del valor por defecto a propósito: obliga a iPhone a volver a activar los toques si esta vista
              // de mapa viene reciclada de un mapa que los tenía apagados (ver "Cómo llegar" en la ficha).
              pointerEvents={Platform.OS === 'ios' ? 'box-none' : undefined}
              initialCamera={googleCamera({ center: mapRegion, zoom: zoomForDelta(mapRegion.latitudeDelta, 800, mapRegion.latitude) })}
              customMapStyle={mapInCity ? CITY_MAP_STYLE : DARK_MAP_STYLE}
              showsUserLocation={hasGps}
              // El logo de Google y lo que se ve quedan arriba de la hoja de "Locales cerca tuyo".
              mapPadding={{ top: 0, left: 0, right: 0, bottom: !mapCardOpen && nearbyMap.length ? (sheetOpen ? 184 : 64) + bottomInset : 0 }}
              onLayout={(e) => setFullMapHeight(e.nativeEvent.layout.height)}
              onPress={() => {
                // Respaldo: si igual llega el toque de un pin, no cerrar la vista previa que ese mismo toque acaba de abrir.
                if (Date.now() - lastPinPress.current < 400) return;
                setPreviewBizId(null);
                setPreviewEventId(null);
              }}
              pitchEnabled={false}
              rotateEnabled={false}
              onRegionChangeComplete={async (r) => {
                fullCenter.current = r;
                // Con el mapa inclinado la región que avisa es mucho más grande que lo que se ve: el acercamiento sale de la cámara.
                const cam = await fullMapRef.current?.getCamera().catch(() => null);
                if (cam?.zoom == null || !fullMapHeight) return;
                const seen = deltaForZoom(cam.zoom, fullMapHeight, r.latitude);
                fullCenter.current = { ...cam.center, latitudeDelta: seen };
                setFullDelta((d) => (Math.abs(d - seen) / d > 0.15 ? seen : d));
              }}
            >
              <CityTiles />
              {pinEntries.map((e) => (
                <BusinessMarker
                  key={e.key}
                  business={e.business}
                  coordinate={fullPins.get(e.key)}
                  onPress={() => {
                    // El mapa no se mueve ni cambia de zoom al tocar un local.
                    // Primero una vista previa; la ficha completa se abre solo al tocarla o deslizarla hacia arriba.
                    // Con sucursales, la vista previa y la ficha muestran la sucursal del pin tocado.
                    lastPinPress.current = Date.now();
                    trackMapPin(e.bizId);
                    setPreviewEventId(null);
                    setPreviewBizId(e.bizId);
                    setPreviewPlaceId(e.placeId);
                  }}
                />
              ))}
              {shownBoosts.map((p) => <BoostZone key={`z${p.id}`} place={p} />)}
              {shownBoosts.map((p) => (
                <BoostMarker
                  key={`x2${p.id}`}
                  place={p}
                  coordinate={fullPins.get(`x2:${p.id}`)}
                  onPress={() => {
                    lastPinPress.current = Date.now();
                    setPreviewBizId(null);
                    setPreviewEventId(null);
                    setBoostSheetId(p.id);
                  }}
                />
              ))}
              {shownEvents.map((e) => (
                <EventMarker
                  key={`ev${e.id}`}
                  event={e}
                  coordinate={fullPins.get(`ev:${e.id}`)}
                  onPress={() => {
                    lastPinPress.current = Date.now();
                    setPreviewBizId(null);
                    setPreviewEventId(e.id);
                  }}
                />
              ))}
            </MapView>
          )}
          {mapInCity ? <MapCredit bottom={(!mapCardOpen && nearbyMap.length ? (sheetOpen ? 184 : 64) : 0) + bottomInset + 6} /> : null}
          {previewGroup ? (
            <MapPreviewCard
              key={previewGroup.business.id}
              business={previewGroup.business}
              benefits={previewGroup.benefits}
              openNow={previewGroup.openNow}
              distance={previewGroup.distance}
              bottomInset={bottomInset}
              solid={live}
              onClose={() => setPreviewBizId(null)}
              onOpen={() => {
                const id = previewGroup.business.id;
                if (previewPlaceId) setPlacePick({ biz: id, place: previewPlaceId });
                setPreviewBizId(null);
                runAfterClose(afterMapClose, true, () => openBusiness(id, 'mapa'));
                setMapOpen(false);
              }}
            />
          ) : null}
          {previewEvent ? (
            <EventPreviewCard
              key={previewEvent.id}
              event={previewEvent}
              distance={hasGps && mapRegion ? distanceMeters(mapRegion, previewEvent.lat, previewEvent.lng) : null}
              bottomInset={bottomInset}
              solid={live}
              onClose={() => setPreviewEventId(null)}
              onOpen={() => {
                const id = previewEvent.id;
                setPreviewEventId(null);
                runAfterClose(afterMapClose, true, () => router.push({ pathname: '/(tabs)/eventos', params: { evento: id } }));
                setMapOpen(false);
              }}
            />
          ) : null}
          <Press
            accessibilityRole="button"
            accessibilityLabel="Cerrar mapa"
            onPress={() => setMapOpen(false)}
            className="absolute bg-card-light rounded-full items-center justify-center"
            style={{ top: topInset + 14, left: 20, width: 44, height: 44 }}
          >
            <X size={18} color={colors.light.text} />
          </Press>
          <View style={{ position: 'absolute', top: topInset + 14, left: 74, right: 20 }}>
            <View className="flex-row items-center bg-card-light rounded-full" style={{ height: 44, paddingHorizontal: 14, gap: 8 }}>
              <Search size={16} color={colors.light.muted} />
              <TextInput
                value={mapSearch}
                onChangeText={setMapSearch}
                accessibilityLabel="Buscar locales y premios"
                placeholder="Buscar locales y premios"
                placeholderTextColor={colors.light.muted}
                returnKeyType="search"
                onSubmitEditing={() => mapResults[0] && focusBusiness(mapResults[0])}
                style={{ flex: 1, fontSize: 13.5, color: colors.light.text }}
              />
              {!!mapSearch && (
                <Press accessibilityRole="button" accessibilityLabel="Borrar búsqueda" onPress={() => setMapSearch('')} hitSlop={8}>
                  <X size={14} color={colors.light.muted} />
                </Press>
              )}
            </View>
            {/* Filtros: se deslizan de costado. Te alcanza con la moneda de Camina y Favoritos con el corazón de Camina. */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10, marginLeft: -50, marginRight: -20 }} contentContainerStyle={{ gap: 8, paddingRight: 20, paddingVertical: 4 }}>
              {([
                // Eventos y Pasos dobles: muestran solo eso (y apagan los filtros de locales); un filtro de locales los apaga a ellos.
                ...((mapEvents ?? []).length ? [{ label: 'Eventos', on: onlyEvents, toggle: () => { clearBizFilters(); setOnlyEvents((v) => !v); }, icon: (
                  <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: EVENT_LILAC, overflow: 'hidden', alignItems: 'center' }}>
                    <RNImage source={require('@/../assets/baifo/festeja.webp')} resizeMode="contain" style={{ width: 14, height: 21, marginTop: 1 }} />
                  </View>
                ) as React.ReactNode }] : []),
                ...((boostPlaces ?? []).length ? [{ label: 'Pasos dobles', on: onlyBoost, toggle: () => { clearBizFilters(); setOnlyBoost((v) => !v); }, icon: (
                  <View style={{ paddingHorizontal: 5, borderRadius: 7, backgroundColor: colors.mint }}>
                    <Text style={{ fontSize: 11, lineHeight: 16, fontWeight: '900', color: colors.mintDark }}>x2</Text>
                  </View>
                ) as React.ReactNode }] : []),
                { label: 'Abierto ahora', on: onlyOpen, toggle: () => { clearKindFilters(); setOnlyOpen((v) => !v); }, icon: null as React.ReactNode },
                { label: 'Te alcanza', on: onlyAfford, toggle: () => { clearKindFilters(); setOnlyAfford((v) => !v); }, icon: <Coin size={16} /> },
                { label: 'Favoritos', on: onlyFavs, toggle: () => { clearKindFilters(); setOnlyFavs((v) => !v); }, icon: <CaminaHeart size={15} /> },
                { label: 'Destacados', on: onlyFeatured, toggle: () => { clearKindFilters(); setOnlyFeatured((v) => !v); }, icon: <Coin size={16} gold /> },
                ...categories.filter((c) => c !== 'Todos').map((c) => ({ label: c, on: mapCat === c, toggle: () => { clearKindFilters(); setMapCat((v) => (v === c ? null : c)); }, icon: null as React.ReactNode })),
              ]).map((c) => (
                <Press
                  key={c.label}
                  accessibilityRole="button"
                  accessibilityState={{ selected: c.on }}
                  aria-pressed={c.on}
                  haptic="selection"
                  onPress={c.toggle}
                  className="rounded-full"
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 13, height: 36, backgroundColor: c.on ? colors.aquaDeep : '#fff', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 3 }}
                >
                  {c.icon}
                  <Text numberOfLines={1} style={{ fontSize: 12.5, fontWeight: '700', color: c.on ? '#fff' : colors.light.text }}>{c.label}</Text>
                </Press>
              ))}
            </ScrollView>
            {mapResults.length > 0 && (
              <View className="bg-card-light" style={{ marginTop: 6, borderRadius: 20, overflow: 'hidden' }}>
                {mapResults.map((b) => (
                  <Press
                    key={b.id}
                    accessibilityRole="button"
                    onPress={() => focusBusiness(b)}
                    style={{ paddingHorizontal: 16, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 10 }}
                  >
                    <MapPin size={15} color={colors.purple} />
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ fontWeight: '700', fontSize: 13, color: colors.light.text }}>{b.name}</Text>
                      <Text numberOfLines={1} style={{ fontSize: 12, color: colors.light.muted }}>{b.category}</Text>
                    </View>
                  </Press>
                ))}
              </View>
            )}
            {!!mapSearch.trim() && mapResults.length === 0 && (
              <View className="bg-card-light" style={{ marginTop: 6, borderRadius: 20, padding: 14 }}>
                <Text style={{ fontSize: 12.5, color: colors.light.muted }}>No encontramos “{mapSearch.trim()}” en el mapa.</Text>
              </View>
            )}
          </View>
          {/* Locales cerca tuyo: hoja abajo del mapa. Se achica tocando la barrita o deslizando hacia abajo y se esconde mientras hay un local abierto. */}
          {mapCardOpen || !nearbyMap.length ? null : (
            <MapCardMotion>
            <View {...sheetPan.panHandlers} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: bottomInset + 8, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: '#1d1530', borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }}>
              <Press accessibilityRole="button" accessibilityLabel={sheetOpen ? 'Achicar la lista de locales' : 'Ver locales cerca tuyo'} onPress={() => setSheetOpen((v) => !v)} feedback="none"
                style={{ paddingTop: 8, paddingHorizontal: 20, paddingBottom: 6 }}>
                <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.35)' }} />
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                  <Text style={{ color: '#fff', fontWeight: '800', fontSize: 17 }}>Locales cerca tuyo</Text>
                  <Text style={{ color: colors.aqua, fontWeight: '700', fontSize: 12.5 }}>{nearbyMap.length} {nearbyMap.length === 1 ? 'local' : 'locales'}</Text>
                </View>
              </Press>
              {sheetOpen ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 10, paddingTop: 4, paddingBottom: 4 }}>
                  {nearbyMap.map((x) => {
                    const featured = isFeatured(x.business);
                    return (
                      <Press key={x.business.id} accessibilityRole="button" accessibilityLabel={`${x.business.name}, ${x.business.category}`}
                        onPress={() => { focusBusiness(x.business); lastPinPress.current = Date.now(); trackMapPin(x.business.id); setPreviewBizId(x.business.id); setPreviewPlaceId(null); }}
                        style={{ width: 236, padding: 12, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: featured ? 1.5 : 1, borderColor: featured ? GOLD : 'rgba(255,255,255,0.1)' }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                          {businessIcon(x.business.name, 46, x.business.logo_url, x.business.category, featured)}
                          <View style={{ flex: 1 }}>
                            <Text numberOfLines={1} style={{ color: '#fff', fontWeight: '800', fontSize: 14.5 }}>{x.business.name}</Text>
                            <Text numberOfLines={1} style={{ color: '#C4B8E8', fontSize: 12 }}>
                              {x.business.category}{x.distance != null && x.distance < MAX_SHOWN_DISTANCE_M ? ` · ${formatDistance(x.distance)}` : ''}
                            </Text>
                          </View>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
                          {x.minCost != null ? (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(98,240,182,0.14)' }}>
                              <Coin size={15} />
                              <Text style={{ color: colors.aqua, fontWeight: '800', fontSize: 12 }}>desde {x.minCost}</Text>
                            </View>
                          ) : <Text style={{ color: '#C4B8E8', fontSize: 12 }}>Sin premios por ahora</Text>}
                          {x.prizes > 0 ? <Text style={{ color: '#C4B8E8', fontSize: 11.5 }}>{x.prizes} {x.prizes === 1 ? 'premio' : 'premios'}</Text> : null}
                        </View>
                      </Press>
                    );
                  })}
                </ScrollView>
              ) : null}
            </View>
            </MapCardMotion>
          )}
          {/* Tocar el logo de Google (abajo a la izquierda) abre Google Maps en la zona que se está viendo. */}
          {!mapCardOpen && nearbyMap.length ? null : <Press
            accessibilityRole="link"
            accessibilityLabel="Abrir en Google Maps"
            onPress={() => {
              const c = fullCenter.current ?? mapRegion;
              if (c) openGoogleMaps(c.latitude, c.longitude, c.latitudeDelta);
            }}
            style={{ position: 'absolute', left: 0, bottom: 0, width: 130, height: 34 + bottomInset }}
          />}
          {/* Con un local seleccionado se oculta: la hoja de vista previa ocupa ese lugar. */}
          {mapCardOpen ? null : (
          <Animated.View entering={FadeIn.delay(160).duration(200)} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          <Press
            accessibilityRole="button"
            accessibilityLabel="Centrar el mapa en dónde estás"
            onPress={centerOnMe}
            className="absolute items-center justify-center rounded-full bg-card-light"
            style={{ bottom: nearbyMap.length ? (sheetOpen ? 196 : 76) + bottomInset : 44, right: 20, width: 48, height: 48, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 4 }}
          >
            <Locate size={22} color={colors.aquaDeep} />
          </Press>
          </Animated.View>
          )}
          {/* Ficha de un lugar de Pasos dobles: encima del mapa (no otro panel, en iPhone dos paneles juntos se traban). */}
          {boostSheetPlace ? (
            <BoostSheet
              place={boostSheetPlace}
              onClose={() => setBoostSheetId(null)}
              onShowOnMap={() => {
                const p = boostSheetPlace;
                setBoostSheetId(null);
                const d = Math.max(0.004, (p.radius_m * 4) / 111000);
                flyTo(p.lat, p.lng, d);
              }}
            />
          ) : null}
        </View>
      </Modal>

      {/* Ficha del comercio */}
      <Modal
        visible={!!profileGroup}
        // Con la foto que crece, la animación es propia y detrás se sigue viendo la lista.
        animationType={growFrom ? 'none' : 'slide'}
        transparent={!!growFrom}
        onRequestClose={() => (galleryOpen ? (setGalleryOpen(false), setViewerList(null)) : localCodeFor ? setLocalCodeFor(null) : detailBenefitId ? setDetailBenefitId(null) : activeRedemption ? closeCode() : leaveProfile())}
        onDismiss={() => flushAfterClose(afterProfileClose)}>
        {profileGroup && (
          <GrowFromCard ref={growRef} origin={growFrom} onOpened={() => setFichaOpened(true)} onClosing={() => setFichaOpened(false)}>
          <View className="flex-1 bg-bg-light dark:bg-bg-dark">
            <ScrollView
              contentContainerClassName="pb-12"
              showsVerticalScrollIndicator={false}
              // iPhone: jalar la ficha hacia abajo estando arriba del todo la cierra (como en las demás hojas).
              scrollEventThrottle={16}
              onScrollEndDrag={(e) => {
                if (Platform.OS === 'ios' && e.nativeEvent.contentOffset.y < -90 && !galleryOpen && !detailBenefitId && !localCodeFor && !activeRedemption) leaveProfile();
              }}>
              <View style={{ height: 232, backgroundColor: colors.purple }}>
                {profileGroup.business.cover_url ? (
                  <Press
                    onPress={() => openViewer(null, 0)}
                    style={{ width: '100%', height: '100%' }}
                    accessibilityLabel="Ver las fotos del local"
                  >
                    <CachedImage source={{ uri: profileGroup.business.cover_url }} cachePolicy="memory-disk" priority="high" style={{ width: '100%', height: '100%' }} contentFit="cover" />
                  </Press>
                ) : (
                  <View style={{ flex: 1, backgroundColor: colors.authBg }} />
                )}
                {galleryPhotos.length > 1 && (
                  <View
                    pointerEvents="none"
                    className="absolute flex-row items-center rounded-full"
                    style={{ right: 16, top: coverBtnTop + 5, height: 30, gap: 5, backgroundColor: 'rgba(18,10,30,0.62)', paddingHorizontal: 12 }}
                  >
                    <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>{galleryPhotos.length} fotos</Text>
                  </View>
                )}
                <Press
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar"
                  onPress={leaveProfile}
                  hitSlop={12}
                  className="absolute bg-card-light rounded-full items-center justify-center"
                  style={{ top: coverBtnTop, left: 16, width: 40, height: 40, zIndex: 5, elevation: 5 }}
                >
                  <X size={18} color={colors.light.text} />
                </Press>
              </View>
              {profileGroup.business.opening_hours && hoursOpen ? (
                <HoursSheet
                  openingHours={profileGroup.business.opening_hours}
                  visible
                  onClose={() => setHoursOpen(false)}
                  places={profilePlaces.map((p) => ({ id: p.id, label: p.label, address: p.address, openingHours: p.opening_hours }))}
                  initialPlaceId={profilePlaceId}
                />
              ) : null}

              <View className="px-5" style={{ marginTop: -LOGO / 2 - 6 }}>
                {/* Logo grande que sube sobre la portada, con borde del fondo para que se despegue de la foto. */}
                <View style={{ alignSelf: 'flex-start', padding: 4, borderRadius: (LOGO + 8) * 0.28, backgroundColor: isDark ? colors.dark.bg : colors.light.bg, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6 }}>
                  {businessIcon(profileGroup.business.name, LOGO, profileGroup.business.logo_url, profileGroup.business.category, isFeatured(profileGroup.business))}
                </View>
                {/* Horario justo debajo de la portada, a la derecha del logo (pedido de Marcos: no encima de la foto).
                    La distancia va junto a la categoría: a la derecha chocaba con el corazón de favoritos. */}
                {profileGroup.business.opening_hours ? (
                  <View className="absolute items-end" style={{ right: 20, top: LOGO / 2 + 18, left: LOGO + 36 }}>
                    <HoursCoverChip openingHours={profileGroup.business.opening_hours} onPress={() => setHoursOpen(true)} style={{ backgroundColor: colors.authBg }} />
                  </View>
                ) : null}
                <View className="flex-row items-center justify-between mt-4">
                  <View className="flex-1 flex-row items-center" style={{ gap: 8 }}>
                    <Text className="text-[26px] font-extrabold text-text-light dark:text-text-dark shrink" style={{ letterSpacing: -0.5 }}>
                      {profileGroup.business.name}
                    </Text>
                    {isFeatured(profileGroup.business) && <GoldBadge size={24} />}
                  </View>
                  <Press accessibilityRole="button" accessibilityLabel={favorites.isFavorite(profileGroup.business.id) ? 'Quitar de favoritos' : 'Agregar a favoritos'} onPress={() => favorites.toggle(profileGroup.business.id)} hitSlop={10} className="border rounded-full items-center justify-center" style={{ width: 40, height: 40, marginTop: 14, ...glassChip(isDark) }}>
                    <Heart size={19} color={favorites.isFavorite(profileGroup.business.id) ? favorite : muted} fill={favorites.isFavorite(profileGroup.business.id) ? favorite : 'none'} />
                  </Press>
                </View>

                <Text className="text-[13px] text-muted-light dark:text-muted-dark">
                  {profileGroup.business.category}
                  {profileDistance != null && profileDistance < MAX_SHOWN_DISTANCE_M ? (
                    <>
                      {' · Estás a '}
                      <Text className="font-bold text-text-light dark:text-text-dark">{formatDistance(profileDistance)}</Text>
                    </>
                  ) : null}
                </Text>
                {(redeemCounts?.[profileGroup.business.id] ?? 0) >= 100 ? (
                  <Text className="text-[13px] font-semibold text-aqua-ink dark:text-aqua mt-1">
                    {redeemCounts![profileGroup.business.id].toLocaleString('es-BO')} {plural(redeemCounts![profileGroup.business.id], 'canje', 'canjes')} en este local
                  </Text>
                ) : null}

                {profilePlaces.length > 1 && profilePlace ? (
                  <>
                    <Press
                      accessibilityRole="button"
                      accessibilityLabel={`Sucursal ${profilePlace.label}. Ver las ${profilePlaces.length} sucursales`}
                      onPress={() => setBranchesOpen(true)}
                      className="flex-row items-center border rounded-2xl mt-3"
                      style={{ gap: 10, paddingVertical: 10, paddingHorizontal: 12, ...glassChip(isDark) }}
                    >
                      <View className="bg-aqua-light-light dark:bg-aqua-light-dark items-center justify-center" style={{ width: 34, height: 34, borderRadius: 12 }}>
                        <Storefront size={18} color={isDark ? colors.mint : colors.aquaDeep} />
                      </View>
                      <View className="flex-1">
                        <Text className="text-[12px] text-muted-light dark:text-muted-dark">
                          {pickedPlace ? 'Sucursal elegida' : userPos ? 'Sucursal más cercana' : 'Sucursal'}
                        </Text>
                        <Text className="text-[15px] font-extrabold text-text-light dark:text-text-dark" numberOfLines={1}>{profilePlace.label}</Text>
                      </View>
                      <Text className="text-[13px] font-bold text-aqua-ink dark:text-mint">Ver las {profilePlaces.length}</Text>
                      <ChevronDown size={16} color={isDark ? colors.mint : colors.aquaDeep} />
                    </Press>
                    {branchesOpen ? (
                      <BranchSheet
                        visible
                        businessName={profileGroup.business.name}
                        category={profileGroup.business.category}
                        logoUrl={profileGroup.business.logo_url}
                        featured={isFeatured(profileGroup.business)}
                        places={profilePlaces}
                        selectedId={profilePlaceId}
                        pos={userPos}
                        prizesAt={prizesAtPlace}
                        onSelect={(placeId) => {
                          setPlacePick({ biz: profileGroup.business.id, place: placeId });
                          setBranchesOpen(false);
                        }}
                        onClose={() => setBranchesOpen(false)}
                      />
                    ) : null}
                  </>
                ) : null}

                {profileGroup.business.description ? (
                  <BusinessDescription key={profileGroup.business.id} text={profileGroup.business.description} />
                ) : null}


                {/* Dirección en una sola fila (toca y abre el mapa) y las redes como botones redondos de ícono:
                    antes eran pastillas con texto que ocupaban dos o tres filas y cargaban la ficha. */}
                {profileGroup.business.address ? (
                  <Press
                    accessibilityRole="link"
                    accessibilityLabel={`${profileGroup.business.address}. Ver en el mapa`}
                    onPress={() =>
                      profileGroup.business.lat != null && profileGroup.business.lng != null
                        ? openFullMap(profileGroup.business.lat, profileGroup.business.lng, profileGroup.business.name)
                        : openLink(
                            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${profileGroup.business.name}, ${profileGroup.business.address}`)}`
                          )
                    }
                    className="flex-row items-center mt-5"
                    style={{ gap: 12 }}
                  >
                    <View className="bg-aqua-light-light dark:bg-aqua-light-dark items-center justify-center" style={{ width: 40, height: 40, borderRadius: 14 }}>
                      <MapPin size={19} color={isDark ? colors.mint : colors.aquaDeep} />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[14.5px] font-bold text-text-light dark:text-text-dark" numberOfLines={2}>{profileGroup.business.address}</Text>
                      <Text className="text-[12.5px] text-muted-light dark:text-muted-dark mt-0.5">Ver en el mapa</Text>
                    </View>
                    <ChevronRight size={16} color={muted} />
                  </Press>
                ) : null}
                {!profileGroup.business.opening_hours && profileGroup.business.hours_text ? (
                  <View className="flex-row mt-3">
                    <BusinessHours openingHours={null} hoursText={profileGroup.business.hours_text} />
                  </View>
                ) : null}
                {(() => {
                  const bz = profileGroup.business;
                  const ink = isDark ? colors.dark.text : colors.light.text;
                  const links: { key: string; label: string; icon: React.ReactNode; onPress: () => void }[] = [];
                  if (bz.phone && bz.phone.replace(/\D/g, '').length >= 7) links.push({ key: 'wa', label: `Escribir por WhatsApp a ${bz.name}`, icon: <WhatsappIcon size={20} color={ink} />, onPress: () => openWhatsapp(whatsappUrl(bz.phone!), bz.phone!) });
                  if (bz.instagram) links.push({ key: 'ig', label: `Abrir el Instagram de ${bz.name}`, icon: <Instagram size={20} color={ink} />, onPress: () => openLink(socialUrl(bz.instagram!, 'https://instagram.com/')) });
                  if (bz.facebook) links.push({ key: 'fb', label: `Abrir el Facebook de ${bz.name}`, icon: <FacebookIcon size={20} color={ink} />, onPress: () => openLink(socialUrl(bz.facebook!, 'https://facebook.com/')) });
                  if (bz.tiktok) links.push({ key: 'tt', label: `Abrir el TikTok de ${bz.name}`, icon: <TiktokIcon size={20} color={ink} />, onPress: () => openLink(socialUrl(bz.tiktok!, 'https://tiktok.com/@')) });
                  if (bz.website) links.push({ key: 'web', label: `Abrir la página web de ${bz.name}`, icon: <GlobeIcon size={20} color={ink} />, onPress: () => openLink(websiteUrl(bz.website!)) });
                  if (!links.length && !bz.catalog_url) return null;
                  return (
                    <View className="flex-row flex-wrap items-center mt-4" style={{ gap: 10 }}>
                      {links.map((l) => (
                        <Press key={l.key} accessibilityRole="link" accessibilityLabel={l.label} onPress={l.onPress} className="border rounded-full items-center justify-center" style={{ width: 46, height: 46, ...glassChip(isDark) }}>
                          {l.icon}
                        </Press>
                      ))}
                      {bz.catalog_url ? (
                        <Press
                          accessibilityRole="link"
                          accessibilityLabel={`Ver el catálogo de ${bz.name}`}
                          onPress={() => openLink(bz.catalog_url!)}
                          className="flex-row items-center border rounded-full"
                          style={{ height: 46, gap: 7, paddingHorizontal: 16, ...glassChip(isDark) }}
                        >
                          <Books size={18} color={ink} />
                          <Text className="text-[13px] font-bold text-text-light dark:text-text-dark">Catálogo</Text>
                        </Press>
                      ) : null}
                    </View>
                  );
                })()}

                <LevelCard businessId={profileGroup.business.id} name={profileGroup.business.name} logoUrl={profileGroup.business.logo_url} />
                <CatalogSection businessId={profileGroup.business.id} onOpenImages={(list, i) => openViewer(list, i)} />

                {profileGroup.benefits.length === 0 ? (
                  <Text className="text-[14px] leading-5 text-muted-light dark:text-muted-dark mt-7">
                    Este local todavía no tiene premios para canjear. Cuando los cargue, los vas a ver aquí.
                  </Text>
                ) : null}

                {(['gratis', 'descuento'] as const).map((type) => {
                  const list = profileGroup.benefits.filter((b) => b.type === type);
                  if (list.length === 0) return null;
                  return (
                    <View key={type} className="mt-7">
                      <Text className="text-text-light dark:text-text-dark mb-3" style={typo.section}>
                        {type === 'gratis' ? 'Premios disponibles' : 'Descuentos'}
                      </Text>
                      <View style={{ gap: 12 }}>
                        {list.map((b) => {
                          const { available, myPending, atBranch, notHere, branchBinds, left, limited, outOfStock, freeByCard, cost, canRedeem, redeeming, daysToAfford, note, isWeb } = prizeStates.get(b.id)!;
                          const isLoyaltyPrize = profileGroup.business.loyalty_benefit_id === b.id;
                          const withBooking = !!b.requires_booking && !b.online;
                          return (
                            <Glass
                              key={b.id}
                              className="rounded-3xl p-3.5"
                              style={{ opacity: available && !outOfStock && !notHere ? 1 : 0.7 }}
                            >
                              <Press
                                accessibilityRole="button"
                                accessibilityLabel={`${b.name}${withBooking ? ', con reserva' : ''}. Ver condiciones y canjear`}
                                onPress={() => setDetailBenefitId(b.id)}
                                className="flex-row items-center"
                                style={{ gap: 14 }}
                              >
                                {/* Tocar la foto también abre la hoja del premio (ahí se puede ver en grande). */}
                                {b.image_url ? (
                                  <CachedImage source={{ uri: b.image_url }} style={{ width: 84, height: 84, borderRadius: 18 }} />
                                ) : (
                                  <View className="bg-purple-light-light dark:bg-purple-light-dark items-center justify-center" style={{ width: 84, height: 84, borderRadius: 18 }}>
                                    <Gift size={28} color={colors.purple} />
                                  </View>
                                )}
                                <View className="flex-1">
                                  {withBooking ? <BookingTag style={{ marginBottom: 6 }} /> : null}
                                  <Text className="text-[16px] font-bold text-text-light dark:text-text-dark" numberOfLines={2}>{b.name}</Text>
                                  {isLoyaltyPrize ? (
                                    <Text className="text-[12px] font-bold mt-0.5" style={{ color: '#8F6307' }}>{freeByCard ? 'Premio de tu tarjeta: gratis' : 'Premio de la tarjeta de fidelidad'}</Text>
                                  ) : null}
                                  <Text className="text-[12.5px] text-muted-light dark:text-muted-dark mt-0.5" numberOfLines={2}>
                                    {comboPrice(b) ? `Combo a ${comboPrice(b)}` : b.with_purchase ? `De regalo ${b.with_purchase}` : b.type === 'descuento' ? b.discount_detail ?? 'Descuento' : 'Gratis'}
                                  </Text>
                                  {b.online ? (
                                    <Text className="text-[12px] font-bold mt-0.5 text-aqua-ink dark:text-aqua">
                                      Online · por {b.online_channel ? ONLINE_CHANNEL_LABEL[b.online_channel] : 'redes'}
                                    </Text>
                                  ) : null}
                                  {b.description ? (
                                    <Text className="text-[12.5px] leading-[17px] text-muted-light dark:text-muted-dark mt-1" numberOfLines={3}>
                                      {b.description}
                                    </Text>
                                  ) : null}
                                  <View className="flex-row items-center mt-2" style={{ gap: 8 }}>
                                    <CoinPrice cost={cost} was={freeByCard ? b.cost_points : undefined} dim={!canRedeem} />
                                    {limited && !outOfStock && !notHere && available ? (
                                      <View style={{ flexShrink: 1 }}>{left === 1 ? <Text className="text-[12px] font-extrabold text-warn-deep dark:text-warn-soft">¡Último cupón!</Text> : null}<Text className="text-[12px] font-semibold text-muted-light dark:text-muted-dark">{plural(left, 'Queda', 'Quedan')} {left} {b.online ? plural(left, 'cupo', 'cupos') : branchBinds ? 'hoy en esta sucursal' : (b.daily_quota != null && Math.max(0, b.daily_quota - (remainingToday?.get(b.id) ?? 0)) === left ? 'hoy' : b.weekly_quota != null && Math.max(0, b.weekly_quota - (remainingPeriod?.get(b.id)?.week ?? 0)) === left ? 'esta semana' : 'este mes')}</Text></View>
                                    ) : null}
                                    {notHere && atBranch.kind === 'elsewhere' && atBranch.labels.length ? (
                                      <Text className="text-[12px] font-semibold text-muted-light dark:text-muted-dark" style={{ flexShrink: 1 }} numberOfLines={2}>
                                        Solo en {atBranch.labels.join(', ')}
                                      </Text>
                                    ) : null}
                                  </View>
                                </View>
                              </Press>
                              <Press
                                accessibilityRole="button"
                                accessibilityState={{ busy: redeeming }}
                                onPress={() => {
                                  if (myPending) {
                                    setActiveBenefit(b);
                                    setActiveRedemption(myPending as unknown as Redemption);
                                    return;
                                  }
                                  // Nunca canjea directo: primero la hoja del premio (condiciones, cómo canjear, reserva) y ahí "Canjear".
                                  setDetailBenefitId(b.id);
                                }}
                                haptic="light"
                                accessibilityHint={myPending ? undefined : 'Abre las condiciones del premio'}
                                disabled={redeem.isPending}
                                className={`rounded-2xl items-center justify-center flex-row mt-3 ${canRedeem ? 'bg-aqua-deep' : 'bg-line-light dark:bg-line-dark'}`}
                                style={{ paddingVertical: 11, gap: 8 }}
                              >
                                {redeeming && <Spinner size="small" color="#fff" />}
                                <Text className={canRedeem ? 'text-white' : 'text-muted-light dark:text-muted-dark'} style={{ fontWeight: '700', fontSize: 14 }}>
                                  {redeeming ? 'Canjeando…' : myPending ? (isWeb ? 'Ver mi cupón' : 'Ver mi código') : note ?? 'Canjear'}
                                </Text>
                              </Press>
                              {daysToAfford > 0 ? (
                                <Text className="text-[12px] text-center text-muted-light dark:text-muted-dark mt-1.5">
                                  {daysToAfford === 1 ? 'Lo juntas mañana caminando tu meta' : `Unos ${daysToAfford} días caminando tu meta`}
                                </Text>
                              ) : null}
                            </Glass>
                          );
                        })}
                      </View>
                    </View>
                  );
                })}

                {profileGroup.business.lat != null && profileGroup.business.lng != null ? (
                  <View className="mt-8">
                    <Text className="text-[17px] font-bold text-text-light dark:text-text-dark mb-3">Cómo llegar</Text>
                    <Press
                      onPress={() => openFullMap(profileGroup.business.lat!, profileGroup.business.lng!, profileGroup.business.name)}
                      style={{ height: 170, borderRadius: 22, overflow: 'hidden', backgroundColor: '#1d1b2e' }}
                      accessibilityLabel="Abrir la ubicación en el mapa"
                    >
                      {/* Con las fotos abiertas encima, este mapa se desmonta (ver la vista previa del mapa). */}
                      {inCity(profileGroup.business.lat, profileGroup.business.lng) ? (
                        <City3D
                          key={`${profileGroup.business.id}:${profileGroup.business.lat},${profileGroup.business.lng}`}
                          camera={raised({ center: { latitude: profileGroup.business.lat, longitude: profileGroup.business.lng }, zoom: 16.8 }, -26)}
                          overlay={(project) => <BusinessPin business={profileGroup.business} at={project(profileGroup.business.lat!, profileGroup.business.lng!)} />}
                        />
                      ) : galleryOpen ? null : (
                      <MapView
                        // Al cambiar de sucursal se vuelve a armar el mapa (initialRegion solo vale al montarlo).
                        key={`${profileGroup.business.id}:${profileGroup.business.lat},${profileGroup.business.lng}`}
                        provider={PROVIDER_GOOGLE}
                        style={{ flex: 1 }}
                        initialRegion={{
                          latitude: profileGroup.business.lat,
                          longitude: profileGroup.business.lng,
                          latitudeDelta: 0.006,
                          longitudeDelta: 0.006,
                        }}
                        scrollEnabled={false}
                        zoomEnabled={false}
                        pitchEnabled={false}
                        rotateEnabled={false}
                        toolbarEnabled={false}
                      >
                        <BusinessMarker business={profileGroup.business} />
                      </MapView>
                      )}
                      {/* El toque lo toma esta capa y no pointerEvents="none" en el mapa: en iPhone el mapa de Google se recicla
                          (la próxima pantalla con mapa reusa la misma vista) y react-native-maps no le devuelve los toques al
                          reciclarla, así que el mapa completo quedaba sin poder moverse después de pasar por una ficha. */}
                      <View // Se agranda un 3 %: algunas fotos subidas traen un borde oscuro de 1-3 px y así no se ve ninguna franja dentro del aro.
                        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, transform: [{ scale: 1.03 }] }} />
                    </Press>
                    <Text className="text-[15px] font-bold text-text-light dark:text-text-dark mt-3">
                      {profileGroup.business.name}
                      {profilePlaces.length > 1 && profilePlace ? ` · ${profilePlace.label}` : ''}
                    </Text>
                    {profileGroup.business.address ? (
                      <Text className="text-[13px] leading-[18px] text-muted-light dark:text-muted-dark mt-0.5">{profileGroup.business.address}</Text>
                    ) : null}
                    <Press
                      onPress={() => openFullMap(profileGroup.business.lat!, profileGroup.business.lng!, profileGroup.business.name)}
                      className="rounded-2xl items-center justify-center flex-row mt-3 bg-purple-light-light dark:bg-purple-light-dark"
                      style={{ paddingVertical: 13, gap: 8 }}
                    >
                      <Navigation size={16} color={colors.purple} />
                      <Text style={{ fontWeight: '700', fontSize: 14, color: colors.purple }}>Cómo llegar</Text>
                    </Press>
                  </View>
                ) : null}
                {profileGroup.business.google_review_url ? (
                  <Press
                    onPress={() => openLink(profileGroup.business.google_review_url!)}
                    className="rounded-2xl items-center justify-center flex-row mt-8"
                    style={{ backgroundColor: '#FFF3D1', paddingVertical: 13, gap: 8 }}
                  >
                    <Star size={16} color="#C98A0B" weight="fill" />
                    <Text style={{ fontWeight: '700', fontSize: 14, color: '#9A6A08' }}>Calificar en Google Maps</Text>
                  </Press>
                ) : null}
              </View>
            </ScrollView>
          {/* Fotos del local: una capa dentro de la ficha, NO otro panel (Modal). En iPhone, un panel abierto encima
              de otro y cerrado junto con él dejaba la pantalla sin responder y el mapa, al abrirlo después, no se movía. */}
          {detailBenefit && profileGroup && detailState ? (
            <BenefitDetailOverlay
              key={detailBenefit.id}
              benefit={detailBenefit}
              business={profileGroup.business}
              onClose={() => setDetailBenefitId(null)}
              action={{
                cost: detailState.cost,
                canRedeem: detailState.canRedeem,
                busy: detailState.redeeming,
                pending: detailState.myPending ? (detailState.isWeb ? 'coupon' : 'code') : null,
                note: detailState.note,
                closed: !detailState.available,
                hint: detailState.daysToAfford > 0 ? (detailState.daysToAfford === 1 ? 'Lo juntas mañana caminando tu meta' : `Unos ${detailState.daysToAfford} días caminando tu meta`) : null,
              }}
              onRedeem={redeemFromSheet}
              onOpenPhoto={detailBenefit.image_url ? openDetailPhoto : undefined}
            />
          ) : null}
          {/* Código del local y canje confirmado: capas dentro de la ficha, así la persona sigue en el local. */}
          <LocalCodeSheet
            inline
            visible={!!localCodeFor}
            businessName={localCodeFor?.business.name ?? ''}
            logoUrl={localCodeFor?.business.logo_url}
            category={localCodeFor?.business.category}
            imageUrl={localCodeFor?.image_url}
            benefitName={localCodeFor?.name ?? ''}
            costPoints={localCodeFor?.cost_points ?? 0}
            free={!!localCodeFor && cardPrizeId === localCodeFor.id}
            onClose={() => setLocalCodeFor(null)}
            onSubmit={(code) => (localCodeFor ? submitLocalCode(localCodeFor, code) : Promise.resolve(null))}
            onSuccess={() => {
              const done = localResult.current;
              localResult.current = null;
              if (!done) return;
              setLocalCodeFor(null);
              setActiveBenefit(done.benefit);
              setActiveRedemption(done.redemption);
            }}
          />
          {redemptionBody ? (
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 20, elevation: 20 }}>
              {redemptionBody}
            </View>
          ) : null}
          {/* El visor va después de la hoja del premio: la foto del premio se abre en grande encima de la hoja. */}
          {galleryOpen && (viewerList ?? galleryPhotos).length > 0 ? (
            <PhotoViewer photos={viewerList ?? galleryPhotos} index={galleryIndex} onIndex={setGalleryIndex} onClose={() => { setGalleryOpen(false); setViewerList(null); }} />
          ) : null}
          </View>
          </GrowFromCard>
        )}
      </Modal>

      {/* Código del local (4 números) */}
      <Modal visible={!!verifyGate} transparent animationType="fade" onRequestClose={() => setVerifyGate(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end', padding: 16, paddingBottom: 32 }}>
          {userEmail ? (
            <VerifyEmailCard
              email={userEmail}
              required
              closeLabel="Volver"
              onClose={() => setVerifyGate(null)}
              onVerified={() => {
                // Queda verificado al instante; la persona vuelve y toca Canjear otra vez.
                queryClient.setQueryData(['email-verified', useAuthStore.getState().session?.user.id], true);
                setVerifyGate(null);
                Alert.alert('Correo verificado', 'Listo, ya puedes canjear.');
              }}
            />
          ) : null}
        </View>
      </Modal>

      {/* Código de canje */}
      <Modal visible={!!activeRedemption && !profileGroup} transparent animationType="slide" statusBarTranslucent onRequestClose={closeCode} onDismiss={() => flushAfterClose(afterCodeClose)}>
        {redemptionBody}
      </Modal>
      {story.element}
    </View>
  );
}
