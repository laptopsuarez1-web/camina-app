import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavBarPad } from '@/hooks/useNavBarPad';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { buzz } from '@/lib/haptics';
import { Spinner } from '@/components/ui/Spinner';
import { Alert, Image, Modal, ScrollView, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { Camera, Copy, DownloadSimple, ImageIcon, Share2, X } from '@/components/icons';
import { pickStoryPhoto } from '@/lib/story';
import { useThemeColors } from '@/theme/useThemeColors';
import { friendlyError } from '@/lib/errors';
import { copyCardImage, saveCardToGallery, shareCard } from '@/lib/share-image';
import { CARD_W, cardHeight, type CardFormat, type CardTheme } from '@/components/share/cards';

// Selector de 2 o 3 opciones con el estilo de los filtros de la app (verde oscuro para la elegida).
export function Seg<T extends string>({ label, value, options, onChange, onDark }: { label?: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; onDark?: boolean }) {
  const theme = useThemeColors();
  const muted = onDark ? '#C4B8E8' : theme.muted;
  return (
    <View className="flex-row items-center mb-2.5" style={{ gap: 10 }}>
      {label ? <Text className="text-[12.5px] font-semibold text-muted-light dark:text-muted-dark" style={{ width: 64 }}>{label}</Text> : null}
      <View className={`flex-1 flex-row rounded-full p-1 ${onDark ? '' : 'bg-purple-light-light dark:bg-purple-light-dark'}`} style={onDark ? { backgroundColor: 'rgba(255,255,255,0.12)' } : undefined}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Press
              key={o.value}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              aria-pressed={on}
              haptic="selection"
              feedback="none"
              onPress={() => onChange(o.value)}
              className="flex-1 rounded-full items-center py-2"
              style={on ? { backgroundColor: '#1F7A66' } : undefined}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: on ? '#fff' : muted }}>{o.label}</Text>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

// Interruptor de texto para las opciones de privacidad de la tarjeta (por ejemplo, "Mostrar mi nombre").
export function Toggle({ label, hint, value, onChange, onDark }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void; onDark?: boolean }) {
  return (
    <Press accessibilityRole="switch" accessibilityState={{ checked: value }} onPress={() => onChange(!value)} feedback="row" haptic="selection" className="flex-row items-center py-2" style={{ gap: 12 }}>
      <View className="flex-1">
        <Text className={`text-[13.5px] font-semibold ${onDark ? '' : 'text-text-light dark:text-text-dark'}`} style={onDark ? { color: '#fff' } : undefined}>{label}</Text>
        {hint ? <Text className={`text-[11.5px] ${onDark ? '' : 'text-muted-light dark:text-muted-dark'}`} style={onDark ? { color: '#C4B8E8' } : undefined}>{hint}</Text> : null}
      </View>
      <View style={{ width: 46, height: 27, borderRadius: 14, backgroundColor: value ? '#1F7A66' : '#CFC3E6', padding: 3, justifyContent: 'center' }}>
        <View style={{ width: 21, height: 21, borderRadius: 11, backgroundColor: '#fff', alignSelf: value ? 'flex-end' : 'flex-start' }} />
      </View>
    </Press>
  );
}

// Hoja de compartir: vista previa de la tarjeta, formato (historia o cuadrada), tarjeta clara u oscura y el botón que abre
// la hoja del sistema. `render` dibuja la tarjeta; la hoja la dibuja dos veces: chica para la vista previa y a tamaño real
// fuera de pantalla para capturarla.
export function CardShareSheet({
  visible, onClose, title, filename, extras, render, defaultFormat = 'story',
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  filename: string;
  extras?: ReactNode;
  render: (o: { theme: CardTheme; format: CardFormat }) => ReactNode;
  defaultFormat?: CardFormat;
}) {
  const { height: screenH, width: screenW } = useWindowDimensions();
  const navPad = useNavBarPad();
  // Oscura por defecto: los colores de Camina.
  const [theme, setTheme] = useState<CardTheme>('dark');
  // Tres formas de compartir: la tarjeta de historia, tu foto con tus datos encima (como Strava) o solo el sticker.
  type Mode = 'story' | 'photo' | 'sticker';
  const [mode, setMode] = useState<Mode>(defaultFormat === 'overlay' ? 'sticker' : 'story');
  const format: CardFormat = mode === 'story' ? defaultFormat === 'square' ? 'square' : 'story' : 'overlay';
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<'img' | null>(null);
  const [saved, setSaved] = useState(false);
  // Foto de fondo para la versión transparente: sale en la imagen que se comparte, no en el sticker que se copia.
  const [photo, setPhoto] = useState<string | null>(null);
  const stickerRef = useRef<View>(null);
  const overlay = format === 'overlay';
  const withPhoto = mode === 'photo';
  const shotRef = useRef<View>(null);

  // La vista previa "se asienta" al abrir la hoja y cada vez que cambia de formato o de tema: se nota qué cambió.
  const reduced = useReducedMotion();
  const pop = useSharedValue(1);
  useEffect(() => {
    if (!visible || reduced) { pop.value = 1; return; }
    pop.value = 0;
    pop.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) });
  }, [visible, theme, format, reduced, pop]);
  const popStyle = useAnimatedStyle(() => ({ opacity: 0.35 + 0.65 * pop.value, transform: [{ scale: 0.955 + 0.045 * pop.value }] }));

  const h = cardHeight(format);
  const maxH = Math.min(320, screenH * 0.4);
  const scale = Math.min(maxH / h, (screenW - 80) / CARD_W);

  async function share() {
    setBusy(true);
    try {
      await shareCard(shotRef, { width: CARD_W, height: h }, filename);
    } catch (e) {
      Alert.alert('No pudimos compartir la imagen', friendlyError(e, 'Prueba de nuevo en un momento.'));
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    try {
      const ok = await saveCardToGallery(shotRef, { width: CARD_W, height: h }, filename);
      if (!ok) {
        Alert.alert('Falta el permiso', 'Para guardar la imagen, permite a Camina agregar fotos a tu galería desde los ajustes del teléfono.');
        return;
      }
      setSaved(true);
      buzz.success();
      setTimeout(() => setSaved(false), 2200);
    } catch (e) {
      Alert.alert('No pudimos guardar la imagen', friendlyError(e, 'Prueba de nuevo en un momento.'));
    }
  }

  async function choosePhoto(source: 'camera' | 'library') {
    try {
      const uri = await pickStoryPhoto(source);
      if (uri) setPhoto(uri);
    } catch (e) {
      Alert.alert('No pudimos abrir tus fotos', friendlyError(e, 'Revisa el permiso de fotos e intenta de nuevo.'));
    }
  }

  function flash(k: 'img') {
    setCopied(k);
    buzz.success();
    setTimeout(() => setCopied(null), 2200);
  }

  async function copyImage() {
    try {
      await copyCardImage(stickerRef, { width: CARD_W, height: h });
      flash('img');
    } catch (e) {
      Alert.alert('No pudimos copiar la imagen', friendlyError(e, 'Prueba de nuevo en un momento.'));
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end" style={{ backgroundColor: 'rgba(18,10,30,0.55)' }}>
        {/* Tocar fuera de la hoja la cierra. La hoja NO es un Press: así el contenido se puede deslizar. */}
        <Press accessible={false} feedback="none" onPress={onClose} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        <View className="bg-card-light dark:bg-card-dark rounded-t-[28px] pt-3" style={{ maxHeight: screenH * 0.94 }}>
          <View className="w-9 h-1.5 rounded-full bg-line-light dark:bg-line-dark self-center mb-3" />
          <View className="flex-row items-center justify-between px-5 mb-2">
            <Text accessibilityRole="header" className="text-[19px] font-extrabold text-text-light dark:text-text-dark">{title}</Text>
            <Press accessibilityRole="button" accessibilityLabel="Cerrar" onPress={onClose} hitSlop={10} className="w-8 h-8 rounded-full items-center justify-center bg-purple-light-light dark:bg-purple-light-dark">
              <X size={14} color="#8B4FD1" />
            </Press>
          </View>
          <ScrollView style={{ flexShrink: 1 }} contentContainerClassName="px-5" contentContainerStyle={{ paddingBottom: 40 + navPad }} showsVerticalScrollIndicator={false} bounces keyboardShouldPersistTaps="handled">
            {extras}
            <Seg
              label="Formato"
              value={mode}
              onChange={setMode}
              options={[{ value: 'story', label: 'Historia' }, { value: 'photo', label: 'Con tu foto' }, { value: 'sticker', label: 'Sticker' }]}
            />
            {overlay ? null : <Seg label="Tarjeta" value={theme} onChange={setTheme} options={[{ value: 'dark', label: 'Oscura' }, { value: 'light', label: 'Clara' }]} />}

            {/* Vista previa: la misma tarjeta, achicada. */}
            <Animated.View accessible accessibilityLabel="Vista previa de la tarjeta" style={[popStyle, { alignSelf: 'center', width: CARD_W * scale, height: h * scale, borderRadius: 18 * scale, overflow: 'hidden', marginVertical: 14, backgroundColor: overlay ? '#2A2340' : undefined }]}>
              {withPhoto && photo ? <Image source={{ uri: photo }} accessible={false} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} /> : null}
              {withPhoto && photo ? <LinearGradient pointerEvents="none" colors={['rgba(18,10,30,0)', 'rgba(18,10,30,0.7)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '62%' }} /> : null}
              {overlay && !(withPhoto && photo) ? (
                <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: '#6F6696', alignItems: 'center', paddingTop: 70 * scale }}>
                  {withPhoto ? <Camera size={34} color="rgba(255,255,255,0.75)" /> : null}
                  {withPhoto ? <Text style={{ color: 'rgba(255,255,255,0.85)', fontWeight: '700', fontSize: 12.5, marginTop: 6 }}>Aquí va tu foto</Text> : null}
                </View>
              ) : null}
              <View style={{ position: 'absolute', left: 0, top: 0, width: CARD_W, height: h, transformOrigin: 'top left', transform: [{ scale }] }} pointerEvents="none">
                {render({ theme, format })}
              </View>
            </Animated.View>

            {withPhoto ? (
              // Como en Strava: sacas una foto (o eliges una) y tus datos van encima. Sale como una sola imagen.
              <View className="flex-row mb-2.5" style={{ gap: 8 }}>
                <Press accessibilityRole="button" onPress={() => choosePhoto('camera')} className="flex-1 rounded-2xl py-3.5 flex-row items-center justify-center bg-purple-light-light dark:bg-purple-light-dark" style={{ gap: 7 }}>
                  <Camera size={17} color="#8B4FD1" weight="bold" />
                  <Text className="font-bold text-[14px]" style={{ color: '#8B4FD1' }}>{photo ? 'Otra foto' : 'Sacar foto'}</Text>
                </Press>
                <Press accessibilityRole="button" onPress={() => choosePhoto('library')} className="flex-1 rounded-2xl py-3.5 flex-row items-center justify-center bg-purple-light-light dark:bg-purple-light-dark" style={{ gap: 7 }}>
                  <ImageIcon size={17} color="#8B4FD1" weight="bold" />
                  <Text className="font-bold text-[14px]" style={{ color: '#8B4FD1' }}>De la galería</Text>
                </Press>
              </View>
            ) : null}
            {mode === 'sticker' ? (
              <Press accessibilityRole="button" onPress={copyImage} className="rounded-2xl py-4 flex-row items-center justify-center" style={{ gap: 8, backgroundColor: copied === 'img' ? '#16604F' : '#1F7A66' }}>
                <Copy size={19} color="#fff" weight="bold" />
                <Text className="text-white font-bold text-[15.5px]">{copied === 'img' ? '¡Copiado! Pégalo en tu historia' : 'Copiar para pegar como sticker'}</Text>
              </Press>
            ) : (
              <View className="flex-row" style={{ gap: 8 }}>
                <Press accessibilityRole="button" accessibilityLabel="Guardar en la galería" onPress={save} disabled={withPhoto && !photo} className="rounded-2xl py-4 px-5 flex-row items-center justify-center bg-purple-light-light dark:bg-purple-light-dark" style={{ gap: 7, opacity: withPhoto && !photo ? 0.5 : 1 }}>
                  <DownloadSimple size={18} color="#8B4FD1" weight="bold" />
                  <Text className="font-bold text-[14px]" style={{ color: '#8B4FD1' }}>{saved ? '¡Guardada!' : 'Guardar'}</Text>
                </Press>
                <Press accessibilityRole="button" accessibilityState={{ busy }} onPress={share} disabled={busy || (withPhoto && !photo)} className="flex-1 rounded-2xl py-4 flex-row items-center justify-center" style={{ gap: 8, backgroundColor: '#1F7A66', opacity: withPhoto && !photo ? 0.5 : 1 }}>
                  {busy ? <Spinner color="#fff" /> : <Share2 size={18} color="#fff" weight="bold" />}
                  <Text className="text-white font-bold text-[15px]">Compartir en historias</Text>
                </Press>
              </View>
            )}
            <Text className="text-[11.5px] text-center text-muted-light dark:text-muted-dark mt-2.5" style={{ lineHeight: 16 }}>
              {mode === 'sticker'
                ? 'Copia el sticker, crea tu historia en Instagram con tu foto o video y pégalo con «Agregar sticker».'
                : withPhoto && !photo
                  ? 'Saca una foto o elige una: tus datos van encima, como una sola imagen.'
                  : 'La imagen se arma en tu teléfono. Eliges dónde compartirla: Instagram, WhatsApp o guardarla.'}
            </Text>
          </ScrollView>
        </View>
      </View>

      {/* Tarjeta a tamaño real, fuera de pantalla, para capturarla en 1080 px. */}
      <View pointerEvents="none" style={{ position: 'absolute', left: -5000, top: 0 }}>
        <View ref={shotRef} collapsable={false} style={{ width: CARD_W, height: h }}>
          {withPhoto && photo ? <Image source={{ uri: photo }} accessible={false} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, width: CARD_W, height: h }} /> : null}
          {withPhoto && photo ? <LinearGradient pointerEvents="none" colors={['rgba(18,10,30,0)', 'rgba(18,10,30,0.7)']} style={{ position: 'absolute', left: 0, bottom: 0, width: CARD_W, height: h * 0.62 }} /> : null}
          {visible ? render({ theme, format }) : null}
        </View>
        {/* Sin foto: es lo que se copia como sticker (fondo transparente). */}
        {mode === 'sticker' ? (
          <View ref={stickerRef} collapsable={false} style={{ width: CARD_W, height: h, position: 'absolute', top: h + 20 }}>
            {visible ? render({ theme, format }) : null}
          </View>
        ) : null}
      </View>
    </Modal>
  );
}
