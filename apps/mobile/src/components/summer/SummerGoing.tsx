// «Voy»: marcar a qué fiestas va la persona y ver qué amigos van.
import { Alert, View } from 'react-native';
import { Check } from '@/components/icons';
import { AvatarImage } from '@/components/ui/AvatarImage';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { useSummerGo, type Goer } from '@/hooks/useSummer';
import { friendlyError } from '@/lib/errors';
import type { Party } from '@/lib/summer';
import { INK, MINT, MUTED } from './colors';

const firstName = (g: Goer) => g.full_name.trim().split(/\s+/)[0] || 'Un amigo';

function friendsLine(friends: Goer[], going: boolean) {
  if (!friends.length) return going ? 'Tus amigos ya ven que vas' : 'Marca que vas y tus amigos lo verán';
  const n = friends.map(firstName);
  if (n.length === 1) return `Va ${n[0]}`;
  if (n.length === 2) return `Van ${n[0]} y ${n[1]}`;
  return `Van ${n[0]}, ${n[1]} y ${n.length - 2} más`;
}

export function Faces({ people, size = 28, ring = '#221933' }: { people: Goer[]; size?: number; ring?: string }) {
  if (!people.length) return null;
  return (
    <View accessible={false} style={{ flexDirection: 'row' }}>
      {people.slice(0, 3).map((g, i) => (
        <View key={g.user_id} style={{ marginLeft: i ? -size * 0.32 : 0, borderRadius: size, borderWidth: 2, borderColor: ring, backgroundColor: '#5B31A3', width: size, height: size, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <AvatarImage uri={g.photo_url} style={{ width: size - 4, height: size - 4, borderRadius: size }} fallback={<Text allowFontScaling={false} style={{ color: '#fff', fontWeight: '800', fontSize: size * 0.4 }}>{firstName(g)[0].toUpperCase()}</Text>} />
        </View>
      ))}
    </View>
  );
}

export function GoingRow({ p, goers, people }: { p: Party; goers: Goer[]; people?: number }) {
  const go = useSummerGo();
  const here = goers.filter((g) => g.day === p.date);
  const going = here.some((g) => g.is_me);
  const friends = here.filter((g) => !g.is_me);
  const toggle = () => go.mutate({ day: p.date, going: !going }, { onError: (e) => Alert.alert('No pudimos guardarlo', friendlyError(e, 'Prueba de nuevo en un momento.')) });
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 14, borderRadius: 20, paddingVertical: 11, paddingLeft: 14, paddingRight: 11, backgroundColor: '#221933', borderWidth: 1, borderColor: going ? 'rgba(98,240,182,0.45)' : '#3A2C52' }}>
      <Faces people={friends} size={32} />
      <View style={{ flex: 1 }}>
        {people ? <Text numberOfLines={1} style={{ color: MINT, fontSize: 14, lineHeight: 19, fontWeight: '800' }}>{people.toLocaleString('es-BO')} personas van</Text> : null}
        <Text numberOfLines={2} style={{ color: friends.length ? '#fff' : MUTED, fontSize: 13.5, lineHeight: 18, fontWeight: '700' }}>{friendsLine(friends, going)}</Text>
      </View>
      <Press accessibilityRole="switch" accessibilityState={{ checked: going }} accessibilityLabel={`Voy a ${p.name}`} disabled={go.isPending} onPress={toggle} haptic="selection" feedback="scale"
        style={{ minWidth: 88, height: 42, borderRadius: 14, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, backgroundColor: going ? MINT : 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: going ? MINT : 'rgba(255,255,255,0.3)' }}>
        {going ? <Check size={17} color={INK} /> : null}
        <Text maxFontSizeMultiplier={1.15} style={{ color: going ? INK : '#fff', fontWeight: '800', fontSize: 15 }}>Voy</Text>
      </Press>
    </View>
  );
}
