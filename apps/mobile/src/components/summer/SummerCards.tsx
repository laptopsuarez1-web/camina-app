// Summer en Inicio (banner) y en Eventos (tarjeta grande, mismo tamaño que la de la Ruta).
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { LocalImage } from '@/components/ui/LocalImage';
import { heavy } from '@/components/ruta/heavy';
import { ChevronRight, MapIcon } from '@/components/icons';
import { PARTIES, currentParty, isPartyOver, nextPartyLabel, type nextDouble } from '@/lib/summer';
import { INK, MINT, MUTED, PINK } from './colors';

const LOGO = require('@/../assets/summer/logo.webp');
const ESCENA = require('@/../assets/summer/escena.webp');
const MM = require('@/../assets/summer/mm.webp');

function TimeBox({ n, unit }: { n: number; unit: string }) {
  return (
    <View style={{ width: 46, borderRadius: 12, paddingVertical: 5, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.14)' }}>
      <Text allowFontScaling={false} style={{ ...heavy(), color: '#fff', fontSize: 18, lineHeight: 22 }}>{n}</Text>
      <Text allowFontScaling={false} style={{ color: MUTED, fontSize: 10, lineHeight: 13, fontWeight: '700' }}>{unit}</Text>
    </View>
  );
}

// Inicio: cuánto falta para la próxima fiesta con pasos dobles. Mientras dura, avisa que ya valen doble.
export function SummerHomeCard({ next, onOpen }: { next: ReturnType<typeof nextDouble>; onOpen: () => void }) {
  const title = !next ? '6 fiestas, pasos x2' : next.live ? `Hoy es ${next.party.name}` : `Pasos dobles en ${next.party.name}`;
  const left = next && !next.live ? `Faltan ${next.days ? `${next.days} días, ` : ''}${next.hours} horas y ${next.minutes} minutos` : 'Tus pasos ya valen doble ahí';
  return (
    <Press accessibilityRole="button" accessibilityLabel={`Summer Tarija. ${title}. ${left}`} onPress={onOpen} haptic="light"
      style={{ height: 176, marginHorizontal: 20, borderRadius: 26, overflow: 'hidden', backgroundColor: '#2B1168', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' }}>
      <View style={{ position: 'absolute', right: -50, top: -90, width: 260, height: 260, borderRadius: 130, backgroundColor: '#4A22A6' }} />
      <LinearGradient colors={['rgba(28,10,71,0)', 'rgba(28,10,71,0.85)']} locations={[0.45, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <LocalImage source={LOGO} contentFit="contain" style={{ position: 'absolute', right: 8, top: 7, width: 150, height: 73 }} />
      <View style={{ position: 'absolute', left: 14, top: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <LocalImage source={MM} style={{ width: 30, height: 30, borderRadius: 10 }} />
        <Text maxFontSizeMultiplier={1.1} style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>Summer Tarija</Text>
      </View>
      <View style={{ position: 'absolute', left: 14, right: 14, bottom: 14 }}>
        <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ color: '#fff', fontSize: 16.5, lineHeight: 21, fontWeight: '800', marginBottom: 8 }}>{title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          {next && !next.live ? (
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {next.days ? <TimeBox n={next.days} unit={next.days === 1 ? 'día' : 'días'} /> : null}
              <TimeBox n={next.hours} unit="h" />
              <TimeBox n={next.minutes} unit="min" />
            </View>
          ) : <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ flex: 1, color: MINT, fontSize: 13.5, fontWeight: '700' }}>{next ? left : 'Del 26 al 31 de diciembre'}</Text>}
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5B83A', borderRadius: 999, paddingLeft: 14, paddingRight: 8, paddingVertical: 8, gap: 2 }}>
            <Text maxFontSizeMultiplier={1.1} style={{ color: '#2A1A00', fontSize: 13.5, fontWeight: '800' }}>Ver más</Text>
            <ChevronRight size={16} color="#2A1A00" />
          </View>
        </View>
      </View>
    </Press>
  );
}

export function SummerEventCard({ width, now, onOpen, onMap }: { width: number; now: number; onOpen: () => void; onMap: () => void }) {
  const next = nextPartyLabel(now);
  const today = currentParty(now).day;
  const sceneW = Math.min(352, width - 8);
  return (
    <Press accessibilityRole="button" accessibilityLabel={`6 fiestas Summer con pasos dobles. ${next.top}: ${next.text}`} onPress={onOpen} haptic="light"
      style={{ width, height: Math.round(width * 1.25), borderRadius: 30, overflow: 'hidden', backgroundColor: '#1a1330', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }}>
      <LinearGradient colors={['#2B1168', '#2B1168', '#1C0A47']} locations={[0, 0.55, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <LocalImage source={ESCENA} contentFit="contain" style={{ position: 'absolute', top: width * 0.17, left: (width - sceneW) / 2, width: sceneW, height: sceneW * 0.511 }} />
      <View style={{ position: 'absolute', left: 16, top: 16, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, backgroundColor: MINT }}>
        <Text style={{ color: INK, fontWeight: '800', fontSize: 11.5, letterSpacing: 1 }}>PASOS DOBLES</Text>
      </View>
      <View style={{ position: 'absolute', right: 16, top: 16, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, backgroundColor: 'rgba(26,20,38,0.88)', borderWidth: 1, borderColor: 'rgba(98,240,182,0.5)' }}>
        <Text style={{ color: MINT, fontWeight: '800', fontSize: 9.5, letterSpacing: 1 }}>{next.top}</Text>
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12.5 }}>{next.text}</Text>
      </View>
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 80 }}>
        <Text maxFontSizeMultiplier={1.1} style={{ ...heavy(), fontSize: 24, lineHeight: 29, color: '#fff', textAlign: 'center' }}>6 FIESTAS SUMMER</Text>
        <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ color: MUTED, fontSize: 13, marginTop: 4, textAlign: 'center' }}>Baila, muévete y suma el doble en cada lugar</Text>
        <View className="flex-row" style={{ gap: 6, marginTop: 14 }}>
          {PARTIES.map((p) => (
            <View key={p.day} style={{ flex: 1, borderRadius: 13, paddingVertical: 6, alignItems: 'center', opacity: isPartyOver(p, now) ? 0.45 : 1, backgroundColor: p.day === today ? PINK : 'rgba(255,255,255,0.1)' }}>
              <Text allowFontScaling={false} style={{ color: p.day === today ? '#fff' : MUTED, fontSize: 10.5, fontWeight: '700' }}>{p.wd}</Text>
              <Text allowFontScaling={false} style={{ ...heavy(), color: '#fff', fontSize: 17, lineHeight: 21 }}>{p.day}</Text>
            </View>
          ))}
        </View>
      </View>
      <View className="flex-row" style={{ position: 'absolute', left: 16, right: 16, bottom: 16, gap: 10 }}>
        <Press accessibilityRole="button" onPress={onOpen} haptic="light" feedback="scale" style={{ flex: 1, alignItems: 'center', borderRadius: 16, paddingVertical: 14, backgroundColor: MINT }}>
          <Text maxFontSizeMultiplier={1.15} style={{ color: INK, fontWeight: '800', fontSize: 15 }}>Ver las fiestas</Text>
        </Press>
        <Press accessibilityRole="button" accessibilityLabel="Ver el mapa de las fiestas" onPress={onMap} style={{ width: 120, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', borderRadius: 16, paddingVertical: 14, backgroundColor: 'rgba(255,255,255,0.12)' }}>
          <MapIcon size={17} color="#fff" />
          <Text maxFontSizeMultiplier={1.15} style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>Mapa</Text>
        </Press>
      </View>
    </Press>
  );
}
