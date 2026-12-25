// «Tu noche Summer»: al día siguiente de la fiesta, los pasos que hizo la persona, listos para subir a su historia.
import { useState } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Share2 } from '@/components/icons';
import { CardShareSheet } from '@/components/share/CardShareSheet';
import { CARD_W, cardHeight, type CardFormat, type CardTheme } from '@/components/share/cards';
import { heavy } from '@/components/ruta/heavy';
import { LocalImage } from '@/components/ui/LocalImage';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { STEP_LENGTH_METERS } from '@/constants/business-rules';
import type { SummerNight } from '@/hooks/useSummer';
import { fmtInt } from '@/lib/share-stats';
import { INK, MINT, MUTED, PINK } from './colors';

const LOGO = require('@/../assets/summer/logo.webp');
// Con borde oscuro: sobre rosado o sobre una foto el logo solo no se lee.
const LOGO_BORDE = require('@/../assets/summer/logo-borde.webp');
const ESCENA = require('@/../assets/summer/escena.webp');
const ICON = require('@/../assets/icon.png');

const km = (steps: number) => ((steps * STEP_LENGTH_METERS) / 1000).toFixed(1).replace('.', ',');
const SHADOW = { textShadowColor: 'rgba(0,0,0,0.45)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6 } as const;

function Brand({ ink, borde }: { ink: string; borde?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <LocalImage source={ICON} style={{ width: 24, height: 24, borderRadius: 12 }} />
        <Text allowFontScaling={false} style={{ color: ink, fontWeight: '800', fontSize: 14 }}>caminaapp.com</Text>
      </View>
      <LocalImage source={borde ? LOGO_BORDE : LOGO} contentFit="contain" style={{ width: 104, height: 50 }} />
    </View>
  );
}

// Oscura = morada, clara = rosada. Sin fondo (sticker o foto propia) va solo el texto.
export function NightCard({ night, theme, format }: { night: SummerNight; theme: CardTheme; format: CardFormat }) {
  const { party, steps } = night;
  const h = cardHeight(format);
  const bare = format === 'overlay';
  const pink = theme === 'light' && !bare;
  const accent = pink ? '#fff' : MINT;
  const n = fmtInt(steps);
  const size = Math.min(bare ? 74 : 92, Math.floor((CARD_W - 52) / (n.length * 0.66)));
  const shadow = bare ? SHADOW : null;
  const words = (
    <View>
      <Text allowFontScaling={false} style={[{ color: accent, fontWeight: '800', fontSize: 17, lineHeight: 22 }, shadow]}>Mi noche en {party.name}</Text>
      <Text allowFontScaling={false} numberOfLines={1} style={[{ ...heavy(), color: '#fff', fontSize: size, lineHeight: size * 1.12, letterSpacing: -2 }, shadow]}>{n}</Text>
      <Text allowFontScaling={false} style={[{ ...heavy(), color: '#fff', fontSize: 25, lineHeight: 31 }, shadow]}>pasos bailados</Text>
      <Text allowFontScaling={false} style={[{ color: pink || bare ? '#fff' : MUTED, fontWeight: '700', fontSize: 15, lineHeight: 21, marginTop: 6 }, shadow]}>{km(steps)} km en una noche</Text>
    </View>
  );
  if (bare) {
    return (
      <View style={{ width: CARD_W, height: h, justifyContent: 'flex-end', paddingHorizontal: 26, paddingBottom: 56, gap: 18 }}>
        {words}
        <Brand ink="#fff" borde />
      </View>
    );
  }
  const square = format === 'square';
  return (
    <View style={{ width: CARD_W, height: h, overflow: 'hidden', backgroundColor: pink ? PINK : '#2B1168' }}>
      <LinearGradient colors={pink ? ['#FF3DA8', '#D9067A'] : ['#3B1A8E', '#17083B']} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      {square ? null : <LocalImage source={ESCENA} contentFit="contain" style={{ position: 'absolute', left: (CARD_W - 372) / 2, top: 84, width: 372, height: 190 }} />}
      <View style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 26, paddingTop: 20, paddingBottom: square ? 18 : 62, gap: square ? 14 : 34 }}>
        {words}
        <Brand ink="#fff" borde={pink} />
      </View>
    </View>
  );
}

function useNightShare(night: SummerNight) {
  const [open, setOpen] = useState(false);
  const sheet = (
    <CardShareSheet visible={open} onClose={() => setOpen(false)} title="Tu noche Summer" filename={`mi-noche-summer-${night.party.day}`} render={(o) => <NightCard night={night} {...o} />} />
  );
  return { show: () => setOpen(true), sheet };
}

// En el banner de Inicio (176 de alto) y arriba de la página de Summer.
export function NightBanner({ night, inset = 20 }: { night: SummerNight; inset?: number }) {
  const { show, sheet } = useNightShare(night);
  return (
    <>
      <Press accessibilityRole="button" accessibilityLabel={`Tu noche en ${night.party.name}: ${fmtInt(night.steps)} pasos. Compartir`} onPress={show} haptic="light"
        style={{ height: 176, marginHorizontal: inset, borderRadius: 26, overflow: 'hidden', backgroundColor: '#2B1168', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' }}>
        <LinearGradient colors={['#4A22A6', '#1C0A47']} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <LocalImage source={ESCENA} contentFit="contain" style={{ position: 'absolute', right: -24, top: 6, width: 208, height: 106 }} />
        <View style={{ position: 'absolute', left: 16, top: 16 }}>
          <Text maxFontSizeMultiplier={1.1} style={{ color: MINT, fontSize: 13, lineHeight: 17, fontWeight: '800' }}>Tu noche Summer</Text>
          <Text allowFontScaling={false} style={{ ...heavy(), color: '#fff', fontSize: 38, lineHeight: 46, marginTop: 4 }}>{fmtInt(night.steps)}</Text>
          <Text maxFontSizeMultiplier={1.1} style={{ color: '#fff', fontSize: 14, lineHeight: 19, fontWeight: '700' }}>pasos bailados</Text>
        </View>
        <View style={{ position: 'absolute', left: 16, right: 14, bottom: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ flex: 1, color: MUTED, fontSize: 13 }}>{night.party.name}, {night.party.weekday.toLowerCase()} {night.party.day}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 15, paddingVertical: 9, backgroundColor: MINT }}>
            <Share2 size={15} color={INK} />
            <Text maxFontSizeMultiplier={1.1} style={{ color: INK, fontSize: 13.5, fontWeight: '800' }}>Subir a historia</Text>
          </View>
        </View>
      </Press>
      {sheet}
    </>
  );
}
