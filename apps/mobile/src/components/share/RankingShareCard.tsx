import { forwardRef } from 'react';
import { Image, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '@/components/ui/Text';
import { heavy } from '@/components/ruta/heavy';
import { Avatar, type CinePerson } from '@/components/challenge/ChallengeCinematics';
import { PodiumBadge, PODIUM_LOOK } from '@/components/badges/PodiumBadge';

// Tarjeta del ranking semanal global para compartir como imagen (360 x 640, se fotografía a 1080 px).
// Se dibuja fuera de pantalla y se captura con shareCard; en oscuro, con los colores de las demás tarjetas de la app.
export const RANKING_CARD = { width: 360, height: 640 };
const MINT = '#62F0B6';
const LOGO = require('@/../assets/logo-mint.png');

export const RankingShareCard = forwardRef<View, { position: number; steps: number; weekLabel: string; me: CinePerson }>(function RankingShareCard({ position, steps, weekLabel, me }, ref) {
  const medal = position <= 3 ? (position as 1 | 2 | 3) : null;
  const accent = medal ? PODIUM_LOOK[medal].ring[0] : MINT;
  const name = me.name.trim().split(/\s+/)[0] || me.name;
  return (
    <View ref={ref} collapsable={false} style={{ width: RANKING_CARD.width, height: RANKING_CARD.height, overflow: 'hidden' }}>
      <LinearGradient colors={['#2B1263', '#1A0B40', '#0F0726']} locations={[0, 0.55, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <View style={{ alignItems: 'center', paddingTop: 40 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Image source={LOGO} style={{ width: 24, height: 24 }} />
          <Text style={{ color: MINT, ...heavy(), fontSize: 15, letterSpacing: 1 }}>CAMINA</Text>
        </View>
        <Text style={{ color: '#C4B8E8', fontSize: 12, fontWeight: '700', letterSpacing: 2, marginTop: 22, textTransform: 'uppercase' }}>Ranking semanal · {weekLabel}</Text>
        <View style={{ marginTop: 22 }}>
          <Avatar p={me} size={96} ring={accent} />
        </View>
        <Text numberOfLines={1} style={{ color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 12, maxWidth: 300 }}>{name}</Text>
        <Text allowFontScaling={false} style={{ color: '#fff', ...heavy(), fontSize: 92, lineHeight: 98, marginTop: 10 }}>{position}.º</Text>
        <Text style={{ color: accent, fontSize: 15, fontWeight: '800', letterSpacing: 0.5, marginTop: 0 }}>de todo Camina</Text>
        <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800', marginTop: 16, fontVariant: ['tabular-nums'] }}>{steps.toLocaleString('es-BO')} pasos</Text>
        {medal ? (
          <View style={{ marginTop: 14 }}><PodiumBadge position={medal} size={52} /></View>
        ) : null}
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 34, alignItems: 'center' }}>
        <Text style={{ color: '#fff', ...heavy(), fontSize: 22 }}>¿Me alcanzas?</Text>
        <Text style={{ color: MINT, fontSize: 13, fontWeight: '700', marginTop: 4 }}>Camina y gana · caminaapp.com</Text>
      </View>
    </View>
  );
});
