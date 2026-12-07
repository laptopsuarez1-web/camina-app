import { forwardRef } from 'react';
import { Image, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '@/components/ui/Text';
import { heavy } from '@/components/ruta/heavy';
import { Avatar, type CinePerson } from '@/components/challenge/ChallengeCinematics';
import { CrownMark } from '@/components/CrownMark';
import { PODIUM_LOOK } from '@/components/badges/PodiumBadge';

// Tarjeta del ranking semanal global para compartir como imagen (360 x 640, se fotografía a 1080 px).
// Mismo podio de la app (oro, plata, bronce) con tu foto arriba; fuera del podio, tu foto con el aro verde.
export const RANKING_CARD = { width: 360, height: 640 };
const MINT = '#62F0B6';
const LOGO = require('@/../assets/logo-mint.png');

function headline(position: number) {
  if (position === 1) return ['GANÉ EL', 'RANKING'];
  if (position <= 3) return ['SUBÍ AL', 'PODIO'];
  if (position <= 10) return ['ESTOY EN', 'EL TOP 10'];
  if (position <= 100) return ['ESTOY EN', 'EL TOP 100'];
  return ['ESTA SEMANA', 'CAMINÉ'];
}

export const RankingShareCard = forwardRef<View, { position: number; steps: number; weekLabel: string; me: CinePerson }>(function RankingShareCard({ position, steps, weekLabel, me }, ref) {
  const medal = position <= 3 ? (position as 1 | 2 | 3) : null;
  const ring = medal ? PODIUM_LOOK[medal].ring : [MINT, '#2FB98A'];
  const [l1, l2] = headline(position);
  return (
    <View ref={ref} collapsable={false} style={{ width: RANKING_CARD.width, height: RANKING_CARD.height, overflow: 'hidden', backgroundColor: '#0F0726' }}>
      <LinearGradient colors={['#2B1263', '#1A0B40', '#0F0726']} locations={[0, 0.55, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      {/* Luz suave detrás de la foto, del color del puesto (círculos muy tenues, uno sobre otro). */}
      {[300, 250, 200, 160].map((d) => (
        <View key={d} style={{ position: 'absolute', top: 300 - d / 2, left: 180 - d / 2, width: d, height: d, borderRadius: d / 2, backgroundColor: ring[1], opacity: 0.045 }} />
      ))}

      <View style={{ alignItems: 'center', paddingTop: 34 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Image source={LOGO} style={{ width: 22, height: 22 }} />
          <Text style={{ color: MINT, ...heavy(), fontSize: 14, letterSpacing: 1 }}>CAMINA</Text>
        </View>
        <Text style={{ color: '#fff', ...heavy(), fontSize: 34, lineHeight: 36, textAlign: 'center', marginTop: 16 }}>
          {l1}{'\n'}<Text style={{ color: MINT, ...heavy(), fontSize: 34 }}>{l2}</Text>
        </Text>
        <Text style={{ color: '#C4B8E8', fontSize: 12, fontWeight: '700', letterSpacing: 1.6, marginTop: 10, textTransform: 'uppercase' }}>Ranking semanal · {weekLabel}</Text>
      </View>

      {/* Foto arriba del escalón (podio) o sola con su aro (fuera del podio). */}
      <View style={{ alignItems: 'center', marginTop: 26 }}>
        {position === 1 ? <View style={{ marginBottom: -6, zIndex: 2 }}><CrownMark size={38} /></View> : <View style={{ height: 30 }} />}
        <LinearGradient colors={ring as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 132, height: 132, borderRadius: 66, padding: 5 }}>
          <View style={{ flex: 1, borderRadius: 61, overflow: 'hidden', borderWidth: 3, borderColor: '#1A0B40', alignItems: 'center', justifyContent: 'center' }}>
            <Avatar p={me} size={116} />
          </View>
        </LinearGradient>
        {medal ? (
          <LinearGradient colors={ring as [string, string]} style={{ marginTop: 14, width: 150, height: 80, borderTopLeftRadius: 18, borderTopRightRadius: 18, alignItems: 'center', paddingTop: 6 }}>
            <Text allowFontScaling={false} style={{ ...heavy(), fontSize: 52, lineHeight: 60, color: PODIUM_LOOK[medal].ink }}>{position}</Text>
          </LinearGradient>
        ) : (
          <View style={{ marginTop: 16, paddingHorizontal: 22, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(98,240,182,0.14)', borderWidth: 1.5, borderColor: 'rgba(98,240,182,0.5)' }}>
            <Text allowFontScaling={false} style={{ ...heavy(), fontSize: 40, lineHeight: 46, color: '#fff' }}>{position}.º</Text>
          </View>
        )}
      </View>

      {/* Pasos de la semana, sobre la base del podio. */}
      <View style={{ marginHorizontal: 28, marginTop: medal ? 0 : 18, borderRadius: 20, paddingVertical: 12, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }}>
        <Text style={{ color: '#fff', fontSize: 30, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -0.5 }}>{steps.toLocaleString('es-BO')}</Text>
        <Text style={{ color: '#C4B8E8', fontSize: 13, fontWeight: '600', marginTop: 1 }}>pasos esta semana · {position}.º de todo Camina</Text>
      </View>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 26, alignItems: 'center' }}>
        <Text style={{ color: '#fff', ...heavy(), fontSize: 22 }}>¿Me alcanzas?</Text>
        <Text style={{ color: MINT, fontSize: 12.5, fontWeight: '700', marginTop: 4, letterSpacing: 0.3 }}>Camina y gana · caminaapp.com</Text>
      </View>
    </View>
  );
});
