import { useEffect, useState } from 'react';
import { useLatest } from '@/hooks/useLatest';
import { Animated, Easing, PanResponder, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { openWhatsapp } from '@/lib/open-link';
import { WhatsappIcon, Gift, X, Calendar } from '@/components/icons';
import { useColorScheme } from 'nativewind';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { Coin } from '@/components/ui/Coin';
import { Spinner } from '@/components/ui/Spinner';
import { BusinessAvatar } from '@/components/CategoryAvatar';
import type { OpeningHours } from '@/components/BusinessHours';
import { colors } from '@/theme/tokens';
import { ONLINE_CODE_TTL_DAYS } from '@/constants/business-rules';
import { plural } from '@/lib/format';
import {
  PurchaseChip, NewCustomerChip, ChannelChip, CostPill, HowToGetThere, Conditions, HowToRedeem, PlaceBlock, WhatIncludes, conditionsOf,
  BookingTag, ClosedTag, validityText,
} from '@/components/BenefitInfo';

// Hoja de un premio dentro de la ficha del local. Es una capa dentro de la ficha y NO otro Modal:
// en iPhone un panel abierto encima de otro dejaba la pantalla sin responder (ver las fotos del local).
// Tocar un premio SIEMPRE abre esta hoja primero (condiciones, cómo canjear, si es con reserva) y recién aquí se canjea.
// No hay un "¿Estás seguro?" después: el botón de abajo ya es la confirmación.
type Benefit = {
  name: string;
  description?: string | null;
  with_purchase?: string | null;
  new_customers_only?: boolean;
  combo_items?: string | null;
  combo_price_bs?: number | string | null;
  combo_regular_bs?: number | string | null;
  discount_detail?: string | null;
  discount_percent?: number | null;
  cost_points: number;
  dine_in_only?: boolean;
  valid_from?: string | null;
  valid_to?: string | null;
  valid_days_mask?: number;
  online?: boolean;
  online_channel?: string | null;
  requires_booking?: boolean;
  booking_note?: string | null;
  image_url?: string | null;
};
type Business = {
  name: string; lat?: number | null; lng?: number | null; address?: string | null; hours_text?: string | null; opening_hours?: OpeningHours; phone?: string | null;
  logo_url?: string | null; cover_url?: string | null; category?: string | null;
};

// Qué puede hacer la persona con el botón de abajo. Lo calcula la ficha (horario, cupos, sucursal, saldo).
export type RedeemAction = {
  cost: number; // 0 si es el premio gratis de la tarjeta
  canRedeem: boolean;
  busy?: boolean;
  pending?: 'code' | 'coupon' | null; // ya tiene un código o cupón vigente de este premio
  note?: string | null; // por qué no se puede ahora ("Fuera de horario", "Te faltan 12 Puntos")
  hint?: string | null; // una línea de ayuda debajo ("Unos 3 días caminando tu meta")
  closed?: boolean;
};

const CHANNEL: Record<string, string> = { whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok' };

function stepsFor(b: Benefit): string[] {
  if (b.online && b.online_channel === 'web') {
    return ['Toca Canjear y copia tu cupón.', 'Entra a la página del local y arma tu pedido.', 'Pega el cupón al pagar y ¡listo!'];
  }
  if (b.online) {
    const via = CHANNEL[b.online_channel ?? ''] ?? 'sus redes';
    return [
      `Toca Canjear y te damos un código que dura ${ONLINE_CODE_TTL_DAYS} días.`,
      `Mándale el código al local por ${via} y coordinen la entrega.`,
      'Cuando el local lo confirma se descuentan tus Puntos. ¡Disfrútalo!',
    ];
  }
  if (b.requires_booking) {
    return ['Reserva tu lugar por WhatsApp antes de ir.', 'En el local, toca Canjear y pídele su código de 4 números.', 'Escríbelo en la app y ¡disfruta tu premio!'];
  }
  return ['Acércate al mostrador.', 'Toca Canjear y pídele al local su código de 4 números.', 'Escríbelo en la app y ¡disfruta tu premio!'];
}

const BANNER_H = 128;
const PHOTO = 112;

export function BenefitDetailOverlay({
  benefit: b, business, onClose, action, onRedeem, onOpenPhoto,
}: {
  benefit: Benefit;
  business: Business;
  onClose: () => void;
  action?: RedeemAction;
  onRedeem?: () => void;
  onOpenPhoto?: () => void;
}) {
  const dark = useColorScheme().colorScheme === 'dark';
  const sheetBg = dark ? colors.dark.card : '#FFFFFF';
  // Entra deslizando desde abajo y se cierra deslizando hacia abajo desde el encabezado (o jalando la lista estando arriba),
  // además de la X y de tocar el fondo.
  const [dy] = useState(() => new Animated.Value(700));
  const [fade] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.parallel([
      Animated.spring(dy, { toValue: 0, damping: 22, stiffness: 230, mass: 0.9, useNativeDriver: true }),
      Animated.timing(fade, { toValue: 1, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
  }, [dy, fade]);
  const closeRef = useLatest(onClose);
  const dismiss = () => {
    Animated.parallel([
      Animated.timing(dy, { toValue: 700, duration: 200, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(fade, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(() => closeRef.current());
  };
  const dismissRef = useLatest(dismiss);
  // eslint-disable-next-line react-hooks/refs -- la ref solo se lee al tocar o arrastrar, no al dibujar
  const [pan] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_e, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_e, g) => dy.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_e, g) => {
        if (g.dy > 80 || g.vy > 0.8) dismissRef.current();
        else Animated.spring(dy, { toValue: 0, useNativeDriver: true }).start();
      },
    })
  );

  const phoneDigits = (business.phone ?? '').replace(/\D/g, '');
  const canWhatsapp = phoneDigits.length >= 7;
  const withBooking = !!b.requires_booking && !b.online;
  const bannerUrl = b.image_url ?? business.cover_url ?? null;
  const cost = action?.cost ?? b.cost_points;
  const whatsapp = () =>
    openWhatsapp(
      `https://wa.me/${phoneDigits}?text=${encodeURIComponent(`Hola, quiero ${withBooking ? 'reservar' : 'coordinar'} mi premio "${b.name}" de Camina.`)}`,
      business.phone ?? phoneDigits,
    );
  const enabled = !!action && (action.canRedeem || !!action.pending) && !action.busy;

  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10, elevation: 10, justifyContent: 'flex-end' }}>
      {/* El fondo es hermano de la hoja (no su padre): así la lista de la hoja recibe el gesto de desplazar sin que otro toque se lo quite. */}
      <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: fade }}>
        <Press accessibilityRole="button" accessibilityLabel="Cerrar premio" feedback="none" onPress={dismiss} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(12,6,22,0.6)' }} />
      </Animated.View>
      <Animated.View style={{ maxHeight: '90%', transform: [{ translateY: dy }] }}>
        <View style={{ flexShrink: 1, borderTopLeftRadius: 30, borderTopRightRadius: 30, overflow: 'hidden', backgroundColor: sheetBg }}>
          {/* Encabezado: la foto del premio desenfocada como portada, el local arriba y la foto nítida a la izquierda, montada sobre el borde. */}
          <View {...pan.panHandlers}>
            <View style={{ height: BANNER_H, overflow: 'hidden' }}>
              {bannerUrl ? (
                <Image source={{ uri: bannerUrl }} blurRadius={26} contentFit="cover" cachePolicy="memory-disk" style={{ position: 'absolute', top: -20, left: -20, right: -20, bottom: -20 }} />
              ) : (
                <LinearGradient colors={[colors.purpleDeep, '#3a2668', '#1c1030']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
              )}
              <LinearGradient
                pointerEvents="none"
                colors={dark ? ['rgba(18,10,30,0.25)', 'rgba(18,10,30,0.35)', sheetBg] : ['rgba(18,10,30,0.18)', 'rgba(18,10,30,0.12)', 'rgba(255,255,255,0.0)']}
                locations={[0, 0.55, 1]}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
              />
              {/* Brillo morado de Camina en una esquina: le da profundidad sin tapar la foto. */}
              <LinearGradient pointerEvents="none" colors={['rgba(139,79,209,0.45)', 'rgba(139,79,209,0)']} start={{ x: 1, y: 0 }} end={{ x: 0.3, y: 0.9 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
              <View className="w-9 h-1.5 rounded-full self-center" style={{ marginTop: 9, backgroundColor: 'rgba(255,255,255,0.6)' }} />
              <View className="flex-row items-center" style={{ position: 'absolute', top: 22, left: 16, right: 16, gap: 8 }}>
                <View className="flex-row items-center rounded-full" style={{ gap: 7, paddingLeft: 4, paddingRight: 11, paddingVertical: 4, backgroundColor: 'rgba(18,10,30,0.42)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', flexShrink: 1 }}>
                  <BusinessAvatar logoUrl={business.logo_url} category={business.category} size={24} />
                  <Text numberOfLines={1} className="text-[13px] font-bold" style={{ color: '#FFFFFF', flexShrink: 1 }}>{business.name}</Text>
                </View>
                <View style={{ flex: 1 }} />
                <Press accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={10} onPress={dismiss} className="items-center justify-center rounded-full" style={{ width: 34, height: 34, backgroundColor: 'rgba(18,10,30,0.42)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' }}>
                  <X size={15} color="#FFFFFF" weight="bold" />
                </Press>
              </View>
            </View>
            {/* Foto del premio a la izquierda (como Pasito) y el costo a la derecha. */}
            <View className="flex-row items-end justify-between" style={{ paddingHorizontal: 20, marginTop: -PHOTO / 2 }}>
              <Press
                accessibilityRole={b.image_url && onOpenPhoto ? 'imagebutton' : undefined}
                accessibilityLabel={b.image_url ? `Foto de ${b.name}. Toca para verla en grande` : undefined}
                disabled={!b.image_url || !onOpenPhoto}
                onPress={onOpenPhoto}
                style={{ width: PHOTO, height: PHOTO, borderRadius: 30, borderWidth: 4, borderColor: sheetBg, backgroundColor: sheetBg, shadowColor: '#120A1E', shadowOpacity: 0.28, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 8 }}
              >
                {b.image_url ? (
                  <Image accessibilityIgnoresInvertColors source={{ uri: b.image_url }} contentFit="cover" cachePolicy="memory-disk" transition={150} style={{ flex: 1, borderRadius: 26 }} />
                ) : (
                  <LinearGradient colors={dark ? ['#3B2566', '#2A1A4A'] : ['#F1EBFA', '#E2D3F7']} style={{ flex: 1, borderRadius: 26, alignItems: 'center', justifyContent: 'center' }}>
                    <Gift size={40} color={dark ? colors.purpleSoft : colors.purple} />
                  </LinearGradient>
                )}
              </Press>
              <View style={{ paddingBottom: 6 }}>
                {cost === 0 ? (
                  <View className="flex-row items-center rounded-full bg-aqua-light-light dark:bg-aqua-light-dark" style={{ gap: 6, paddingHorizontal: 12, paddingVertical: 8 }}>
                    <Coin size={20} />
                    <Text className="text-[15px] font-bold text-aqua-ink dark:text-aqua">Gratis</Text>
                  </View>
                ) : <CostPill cost={cost} />}
              </View>
            </View>
          </View>

          <ScrollView
            style={{ flexShrink: 1 }}
            showsVerticalScrollIndicator={false}
            bounces
            nestedScrollEnabled
            onScrollEndDrag={(e) => { if (e.nativeEvent.contentOffset.y < -70) dismiss(); }}
            scrollEventThrottle={16}
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 14, gap: 22 }}
          >
            <View>
              {withBooking || action?.closed ? (
                <View className="flex-row flex-wrap" style={{ gap: 6, marginBottom: 10 }}>
                  {withBooking ? <BookingTag /> : null}
                  {action?.closed ? <ClosedTag /> : null}
                </View>
              ) : null}
              <Text accessibilityRole="header" className="text-[26px] font-extrabold text-text-light dark:text-text-dark" style={{ lineHeight: 31, letterSpacing: -0.3 }}>{b.name}</Text>
              <Text className="text-[14px] text-muted-light dark:text-muted-dark" style={{ marginTop: 5, lineHeight: 20 }}>
                <Text className="text-[14px] font-bold text-text-light dark:text-text-dark">{business.name}</Text>
                {business.address ? `  ${business.address}` : ''}
              </Text>
              {b.online || b.with_purchase || b.new_customers_only ? (
                <View className="flex-row flex-wrap" style={{ gap: 8, marginTop: 14 }}>
                  {b.online ? <ChannelChip b={b} /> : null}
                  <NewCustomerChip b={b} />
                  <PurchaseChip b={b} />
                </View>
              ) : null}
            </View>

            {/* Con reserva: lo primero que se ve después del título, con el botón para reservar. */}
            {withBooking ? (
              <View className="rounded-3xl bg-purple-light-light dark:bg-purple-light-dark" style={{ padding: 16, gap: 12 }}>
                <View className="flex-row items-center" style={{ gap: 12 }}>
                  <View className="items-center justify-center rounded-2xl" style={{ width: 42, height: 42, backgroundColor: colors.purpleDeep }}>
                    <Calendar size={20} color="#FFFFFF" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[15px] font-extrabold text-text-light dark:text-text-dark">Este premio es con reserva</Text>
                    <Text className="text-[13px] text-muted-light dark:text-muted-dark" style={{ marginTop: 2, lineHeight: 18 }}>
                      {b.booking_note ? b.booking_note : 'Escríbele al local para asegurar tu lugar. Al llegar, lo canjeas con su código.'}
                    </Text>
                  </View>
                </View>
                {canWhatsapp ? (
                  <Press accessibilityRole="link" accessibilityLabel={`Reservar por WhatsApp con ${business.name}`} onPress={whatsapp} className="flex-row items-center justify-center rounded-2xl bg-card-light dark:bg-card-dark" style={{ gap: 8, paddingVertical: 12 }}>
                    <WhatsappIcon size={18} color="#25D366" />
                    <Text className="text-[14px] font-bold text-text-light dark:text-text-dark">Reservar por WhatsApp</Text>
                  </Press>
                ) : null}
              </View>
            ) : null}

            <WhatIncludes text={b.description || (b.combo_items ? `Trae: ${b.combo_items}` : null)} />
            <HowToRedeem steps={stepsFor(b)} />
            <Conditions items={conditionsOf(b)} />
            {canWhatsapp && !withBooking ? (
              <View>
                <Text className="text-[13px] text-muted-light dark:text-muted-dark mb-2">¿Tienes dudas o quieres coordinar horario? Escríbele al local.</Text>
                <Press
                  accessibilityRole="link"
                  accessibilityLabel={`Escribir por WhatsApp a ${business.name}`}
                  onPress={whatsapp}
                  className="flex-row items-center justify-center rounded-full border border-line-light dark:border-line-dark"
                  style={{ gap: 8, paddingVertical: 13 }}
                >
                  <WhatsappIcon size={18} color="#25D366" />
                  <Text className="text-[14.5px] font-bold text-text-light dark:text-text-dark">Escribir al local por WhatsApp</Text>
                </Press>
              </View>
            ) : null}
            <PlaceBlock benefit={b} place={business} showAddress={false} />
            <HowToGetThere place={business} />
          </ScrollView>

          {/* Botón fijo: "Canjear por 35". Si ahora no se puede, dice por qué. */}
          <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 30, borderTopWidth: 1, borderColor: dark ? 'rgba(255,255,255,0.06)' : 'rgba(91,49,163,0.08)' }}>
            {action ? (
              <>
                <Press
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !enabled, busy: !!action.busy }}
                  accessibilityLabel={action.pending ? undefined : enabled ? (cost === 0 ? 'Canjear gratis' : `Canjear por ${cost} ${plural(cost, 'Punto', 'Puntos')}`) : action.note ?? 'No disponible'}
                  haptic="light"
                  disabled={!enabled}
                  onPress={onRedeem}
                  className={`rounded-2xl flex-row items-center justify-center ${enabled ? 'bg-aqua-deep' : 'bg-line-light dark:bg-line-dark'}`}
                  style={{ gap: 8, paddingVertical: 16 }}
                >
                  {action.busy ? <Spinner size="small" color="#fff" /> : null}
                  {action.busy ? (
                    <Text className="text-white text-[16px] font-bold">Canjeando…</Text>
                  ) : action.pending ? (
                    <Text className="text-white text-[16px] font-bold">{action.pending === 'coupon' ? 'Ver mi cupón' : 'Ver mi código'}</Text>
                  ) : enabled ? (
                    cost === 0 ? (
                      <Text className="text-white text-[16px] font-bold">Canjear gratis</Text>
                    ) : (
                      <>
                        <Text className="text-white text-[16px] font-bold">Canjear por</Text>
                        <Coin size={20} />
                        <Text className="text-white text-[16px] font-extrabold">{cost}</Text>
                      </>
                    )
                  ) : (
                    <Text className="text-muted-light dark:text-muted-dark text-[15px] font-bold">{action.note ?? 'No disponible'}</Text>
                  )}
                </Press>
                {action.hint || (action.closed && !b.online) ? (
                  <Text className="text-[12.5px] text-center text-muted-light dark:text-muted-dark" style={{ marginTop: 8 }}>
                    {action.hint ?? `Disponible: ${validityText(b)}`}
                  </Text>
                ) : null}
              </>
            ) : (
              <Press accessibilityRole="button" onPress={dismiss} className="rounded-2xl items-center bg-aqua-deep" style={{ paddingVertical: 15 }}>
                <Text className="text-white text-[15px] font-bold">Entendido</Text>
              </Press>
            )}
          </View>
        </View>
      </Animated.View>
    </View>
  );
}
