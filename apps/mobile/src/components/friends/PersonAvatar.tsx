import { View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { AvatarImage } from '@/components/ui/AvatarImage';
import { colors } from '@/theme/tokens';

// Colores de la marca para quien no tiene foto. Cada persona conserva siempre el suyo, así en una lista
// larga se distinguen de un vistazo en vez de verse todos iguales.
const TONES: readonly [string, string][] = [
  [colors.mint, colors.mintDark],
  [colors.purpleSoft, '#2E1260'],
  [colors.aquaDeep, '#FFFFFF'],
  [colors.purple, '#FFFFFF'],
];

export function personTone(name: string): readonly [string, string] {
  let h = 0;
  for (const ch of name) h = (h * 31 + (ch.codePointAt(0) ?? 0)) % 9973;
  return TONES[h % TONES.length];
}

// Avatar redondo de una persona: su foto o, si no hay, la inicial sobre su color.
export function PersonAvatar({ name, photoUrl, size = 40 }: { name: string; photoUrl?: string | null; size?: number }) {
  const [bg, fg] = personTone(name || 'C');
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <AvatarImage
        uri={photoUrl}
        style={{ width: '100%', height: '100%' }}
        fallback={<Text style={{ fontWeight: '800', color: fg, fontSize: Math.round(size * 0.4) }}>{(name || 'C')[0]?.toUpperCase()}</Text>}
      />
    </View>
  );
}
