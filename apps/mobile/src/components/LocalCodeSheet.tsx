import { useEffect, useRef, useState } from 'react';
import { useNavBarPad } from '@/hooks/useNavBarPad';
import { useLatest } from '@/hooks/useLatest';
import { Spinner } from '@/components/ui/Spinner';
import { AccessibilityInfo, Keyboard, Modal, PanResponder, Platform, TextInput as RNTextInput, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, SlideInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { KeyboardSafe } from '@/components/ui/KeyboardSafe';
import { Text, TextInput } from '@/components/ui/Text';
import { Glass } from '@/components/ui/Glass';
import { useColorScheme } from 'nativewind';
import { Press } from '@/components/ui/Press';
import { Coin } from '@/components/ui/Coin';
import { BusinessAvatar } from '@/components/CategoryAvatar';
import { Image } from 'expo-image';
import { Check } from '@/components/icons';
import { buzz } from '@/lib/haptics';
import { colors } from '@/theme/tokens';
import { useThemeColors } from '@/theme/useThemeColors';

const DIGITS = 4;

type Props = {
  visible: boolean;
  businessName: string;
  logoUrl?: string | null;
  category?: string | null;
  // Foto del premio: si hay, va en el encabezado (la misma que se vio en la hoja del premio).
  imageUrl?: string | null;
  benefitName: string;
  // Puntos que se descuentan; con el premio de la tarjeta de fidelidad no se descuenta nada.
  costPoints: number;
  free: boolean;
  onClose: () => void;
  // Devuelve el mensaje de error para mostrar, o null si el canje salió bien.
  onSubmit: (code: string) => Promise<string | null>;
  // Se llama cuando termina la animación de "listo": ahí el padre abre la pantalla de canje confirmado.
  onSuccess: () => void;
  onDismiss?: () => void;
  // Capa dentro de otra pantalla (la ficha del local) en vez de un panel propio: así no se sale del local.
  inline?: boolean;
  // Textos para usar la misma hoja en otros flujos (la Ruta del mes). Sin esto se ve igual que siempre (canje).
  copy?: { tag: string; title: string; body: string; action: string; done: string };
};

type Phase = 'typing' | 'busy' | 'error' | 'done';

// Una casilla del código: el número "salta" al escribirse y el borde marca cuál es la que sigue.
function Cell({ char, active, phase, index }: { char: string; active: boolean; phase: Phase; index: number }) {
  const theme = useThemeColors();
  const reduced = useReducedMotion();
  const pop = useSharedValue(1);
  const enter = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    enter.value = reduced ? 1 : withDelay(index * 45, withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) }));
  }, [enter, index, reduced]);

  useEffect(() => {
    if (!char || reduced) return;
    pop.value = 0.78;
    pop.value = withSpring(1, { damping: 9, stiffness: 260 });
  }, [char, pop, reduced]);

  // Código correcto: las casillas se encienden en verde una tras otra, como una ola.
  useEffect(() => {
    if (phase !== 'done' || reduced) return;
    // eslint-disable-next-line react-hooks/immutability -- valor compartido de Reanimated: se modifica a propósito
    pop.value = withDelay(index * 70, withSequence(withTiming(1.12, { duration: 130, easing: Easing.out(Easing.quad) }), withSpring(1, { damping: 10, stiffness: 240 })));
  }, [phase, index, pop, reduced]);

  const style = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [{ translateY: (1 - enter.value) * 10 }, { scale: pop.value }],
  }));

  const border =
    phase === 'error' ? colors.dangerFill : phase === 'done' ? colors.aquaDeep : active ? colors.purple : theme.line;
  const digitColor = phase === 'error' ? theme.dangerText : phase === 'done' ? theme.accentText : theme.text;

  return (
    <Animated.View
      style={[
        style,
        {
          flex: 1,
          height: 68,
          borderRadius: 18,
          borderWidth: 2,
          borderColor: border,
          backgroundColor: phase === 'done' ? (theme.dark ? 'rgba(98,240,182,0.14)' : colors.light.aquaLight) : theme.card,
          alignItems: 'center',
          justifyContent: 'center',
        },
      ]}
    >
      <Text style={{ fontSize: 30, fontWeight: '800', color: digitColor }}>{char}</Text>
    </Animated.View>
  );
}

// Hoja para canjear con el código de 4 números que el local le dice a la persona en la caja.
export function LocalCodeSheet({
  visible, businessName, logoUrl, category, imageUrl, benefitName, costPoints, free, onClose, onSubmit, onSuccess, onDismiss, copy, inline,
}: Props) {
  const theme = useThemeColors();
  const navPad = useNavBarPad();
  const dark = useColorScheme().colorScheme === 'dark';
  const reduced = useReducedMotion();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('typing');
  const input = useRef<RNTextInput>(null);
  const shake = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- se reinicia el estado al cambiar el dato de entrada (no es un bucle)
      setCode('');
      setError(null);
      setPhase('typing');
    }
  }, [visible]);

  // En Android, dentro de un Modal (la Ruta del mes), el campo no se puede enfocar mientras la hoja todavía está entrando:
  // quedaba «enfocado» sin teclado y los toques siguientes no hacían nada. Se espera a que el Modal avise que ya se ve.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- al cerrarse, la próxima apertura vuelve a esperar a que se vea
    if (!visible) setShown(false);
  }, [visible]);
  const canFocus = visible && (inline || shown);

  // Abre el teclado. En Android, si el campo ya estaba enfocado (por ejemplo, la persona lo bajó con «atrás»), focus() no
  // hace nada: hay que soltarlo y volver a enfocarlo para que el teclado aparezca.
  function openKeyboard() {
    const el = input.current;
    if (!el) return;
    if (Platform.OS === 'android' && el.isFocused()) {
      el.blur();
      setTimeout(() => input.current?.focus(), 60);
      return;
    }
    el.focus();
  }

  // Al volver a 'typing' (inicio o tras un error) se vuelve a abrir el teclado. Antes se enfocaba en el mismo instante en que
  // se cambiaba la fase, con el campo todavía bloqueado: el enfoque se perdía y no se podía volver a escribir.
  useEffect(() => {
    if (canFocus && phase === 'typing') {
      const t = setTimeout(openKeyboard, Platform.OS === 'android' ? 150 : 50);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- openKeyboard solo usa la ref
  }, [canFocus, phase]);

  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  // Deslizar hacia abajo cierra la hoja (como las otras): se arrastra desde la parte de arriba de la hoja.
  const drag = useSharedValue(0);
  const closeRef = useLatest(onClose);
  const lockedRef = useLatest(phase === 'busy' || phase === 'done');
  // eslint-disable-next-line react-hooks/refs -- la ref solo se lee al tocar o arrastrar, no al dibujar
  const [pan] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => !lockedRef.current,
      onMoveShouldSetPanResponder: (_, g) => !lockedRef.current && g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => { drag.value = Math.max(0, g.dy); },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 80 || g.vy > 0.8) { Keyboard.dismiss(); drag.value = 0; closeRef.current(); }
        else drag.value = withSpring(0, { damping: 18, stiffness: 220 });
      },
      onPanResponderTerminate: () => { drag.value = withSpring(0); },
    }),
  );
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: drag.value }] }));
  // eslint-disable-next-line react-hooks/immutability -- valor compartido de Reanimated: se modifica a propósito
  useEffect(() => { if (visible) drag.value = 0; }, [visible, drag]);

  async function submit() {
    if (code.length !== DIGITS || phase === 'busy' || phase === 'done') return;
    setPhase('busy');
    setError(null);
    const message = await onSubmit(code);
    if (message) {
      setError(message);
      setPhase('error');
      buzz.error();
      // eslint-disable-next-line react-hooks/immutability -- valor compartido de Reanimated: se modifica a propósito
      if (!reduced) shake.value = withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 80 }), withTiming(-8, { duration: 70 }), withTiming(6, { duration: 60 }), withTiming(0, { duration: 50 }));
      if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
      // Las casillas quedan en rojo un momento y se vacían para escribir de nuevo.
      setTimeout(() => {
        setCode('');
        setPhase('typing');
      }, 700);
      return;
    }
    setPhase('done');
    buzz.success();
    setTimeout(onSuccess, reduced ? 150 : 650);
  }

  const cost = copy ? copy.tag : free ? 'Gratis con tu tarjeta' : `${costPoints} ${costPoints === 1 ? 'Punto' : 'Puntos'}`;
  const ready = code.length === DIGITS;

  const content = (
      <KeyboardSafe className="flex-1">
        <View className="flex-1 justify-end" style={{ backgroundColor: 'rgba(18,10,30,0.55)' }}>
          <Press accessible={false} feedback="none" style={{ flex: 1 }} onPress={() => { if (!lockedRef.current) onClose(); }} />
          <Animated.View style={dragStyle}>
          {/* Liquid Glass sobre un fondo que lo vuelve legible: sin ese fondo se transparentaba la lista de locales de atrás y no se leía nada. */}
          <View style={{ borderTopLeftRadius: 32, borderTopRightRadius: 32, backgroundColor: dark ? 'rgba(22,16,31,0.86)' : 'rgba(255,255,255,0.82)' }}>
          <Glass className="rounded-t-[32px] px-6 pt-3" style={{ paddingBottom: 32 + navPad }}>
            <View {...pan.panHandlers} style={{ paddingTop: 4, paddingBottom: 16, marginTop: -4 }}>
              <View className="w-9 h-1.5 rounded-full bg-line-light dark:bg-line-dark self-center" />
            </View>

            <View className="flex-row items-center gap-2.5 mb-5">
              {imageUrl ? (
                <Image source={{ uri: imageUrl }} contentFit="cover" cachePolicy="memory-disk" style={{ width: 44, height: 44, borderRadius: 14 }} />
              ) : (
                <BusinessAvatar logoUrl={logoUrl} category={category} size={38} />
              )}
              <View className="flex-1">
                <Text className="text-[14px] font-bold text-text-light dark:text-text-dark" numberOfLines={1}>{businessName}</Text>
                <Text className="text-xs text-muted-light dark:text-muted-dark" numberOfLines={1}>{benefitName}</Text>
              </View>
              <View className="flex-row items-center gap-1.5 bg-purple-light-light dark:bg-purple-light-dark rounded-full pl-2 pr-3 py-1.5">
                {!free && !copy && <Coin size={14} />}
                <Text className="text-[12px] font-bold text-purple-ink dark:text-purple-soft">{cost}</Text>
              </View>
            </View>

            <Text className="text-[22px] leading-7 font-extrabold text-text-light dark:text-text-dark mb-1">{copy?.title ?? 'Pídele al local su código'}</Text>
            <Text className="text-[13.5px] leading-5 text-muted-light dark:text-muted-dark mb-5">
              {copy?.body ?? 'Son 4 números. Escríbelos aquí y tu canje se confirma al instante.'}
            </Text>

            <Press accessible={false} feedback="none" onPress={openKeyboard}>
              <Animated.View style={[{ flexDirection: 'row', gap: 10 }, shakeStyle]}>
                {Array.from({ length: DIGITS }, (_, i) => (
                  <Cell key={i} index={i} char={code[i] ?? ''} active={phase === 'typing' && i === Math.min(code.length, DIGITS - 1)} phase={phase} />
                ))}
              </Animated.View>
              {/* El campo real es invisible: las casillas lo enfocan al tocarlas y así funciona el teclado numérico y pegar el código. */}
              <TextInput
                ref={input}
                value={code}
                onChangeText={(t) => {
                  if (phase !== 'typing') return;
                  const next = t.replace(/\D/g, '').slice(0, DIGITS);
                  if (next.length > code.length) buzz.selection();
                  setCode(next);
                }}
                keyboardType="number-pad"
                maxLength={DIGITS}
                // En Android el enfoque lo da el efecto de arriba, cuando la hoja ya se ve (autoFocus lo hacía antes de tiempo).
                autoFocus={Platform.OS !== 'android'}
                caretHidden
                textContentType="oneTimeCode"
                accessibilityLabel="Código del local, 4 números"
                onSubmitEditing={submit}
                // En Android el campo invisible tapa las casillas: un toque directo sobre él abre el teclado del sistema aunque falle focus().
                style={[
                  Platform.OS === 'android'
                    ? { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0, color: 'transparent' }
                    : { position: 'absolute', top: 0, left: 0, width: 1, height: 1, opacity: 0, color: 'transparent' },
                  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null,
                ]}
              />
            </Press>

            <View style={{ minHeight: 40 }} className="justify-center mt-3 mb-3">
              {error ? (
                <Text accessibilityLiveRegion="polite" className="text-[13px] leading-5 font-semibold text-center" style={{ color: theme.dangerText }}>
                  {error}
                </Text>
              ) : (
                <Text className="text-[12px] leading-[18px] text-muted-light dark:text-muted-dark text-center">
                  Tienes que estar en el local: usamos tu ubicación solo en este momento.
                </Text>
              )}
            </View>

            <Press
              accessibilityRole="button"
              accessibilityState={{ disabled: !ready || phase !== 'typing', busy: phase === 'busy' }}
              onPress={submit}
              disabled={!ready || phase !== 'typing'}
              className="bg-aqua-deep rounded-2xl py-4 items-center justify-center flex-row gap-2 mb-1.5"
              style={{ opacity: !ready && phase === 'typing' ? 0.5 : 1 }}
            >
              {phase === 'busy' ? (
                <Spinner size="small" color="#fff" />
              ) : phase === 'done' ? (
                <>
                  <Check size={18} color="#fff" />
                  <Text className="text-[15px] font-bold text-white">{copy?.done ?? '¡Canjeado!'}</Text>
                </>
              ) : (
                <Text className="text-[15px] font-bold text-white">{copy?.action ?? 'Canjear'}</Text>
              )}
            </Press>
            <Press accessibilityRole="button" hitSlop={8} onPress={onClose} disabled={phase === 'busy' || phase === 'done'} className="py-2.5 items-center">
              <Text className="text-[13px] text-muted-light dark:text-muted-dark">Todavía no</Text>
            </Press>
          </Glass>
          </View>
          </Animated.View>
        </View>
      </KeyboardSafe>
  );

  if (inline) {
    return visible ? (
      <Animated.View entering={reduced ? FadeIn.duration(150) : SlideInDown.springify().damping(20).stiffness(220)} exiting={FadeOut.duration(160)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 15, elevation: 15 }}>
        {content}
      </Animated.View>
    ) : null;
  }
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} onDismiss={onDismiss} onShow={() => setShown(true)}>
      {content}
    </Modal>
  );
}
