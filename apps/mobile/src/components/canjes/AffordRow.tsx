import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { Image as CachedImage } from 'expo-image';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { Coin } from '@/components/ui/Coin';
import { BusinessAvatar } from '@/components/CategoryAvatar';
import { pickPrizes } from '@/components/home/HomeSections';
import type { BenefitWithBusiness } from '@/hooks/useBenefits';
import { GOLD, isFeatured, GoldBadge } from '@/components/ui/Featured';
import { plural } from '@/lib/format';
import { colors } from '@/theme/tokens';
import { typo } from '@/theme/type';

const W = 164;

// Arriba de Premios: lo que la persona ya puede canjear hoy con sus Puntos, con la foto del premio
// (o la del local si el premio no tiene). Si todavía no le alcanza para nada, no se muestra.
export function AffordRow({ benefits, balance, pos, onOpen, tag }: {
  benefits: BenefitWithBusiness[];
  balance: number;
  pos: { latitude: number; longitude: number } | null;
  onOpen: (businessId: string) => void;
  // Etiqueta del descuento ("-20%"): nadie tiene que creer que un descuento es gratis.
  tag: (b: BenefitWithBusiness) => string | null;
}) {
  const items = useMemo(() => pickPrizes(benefits.filter((b) => b.cost_points <= balance), pos), [benefits, balance, pos]);
  if (items.length === 0) return null;
  return (
    <View style={{ marginBottom: 18 }}>
      <Text accessibilityRole="header" className="px-5 text-text-light dark:text-text-dark" style={[typo.section, { marginBottom: 10 }]}>Te alcanza ahora</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>
        {items.map(({ b }) => {
          const photo = b.image_url ?? b.business.cover_url ?? null;
          const off = tag(b);
          return (
            <Press
              key={b.id}
              accessibilityRole="button"
              accessibilityLabel={`${b.name}, ${b.business.name}${off ? `, ${off} de descuento` : ''}${b.with_purchase ? `, ${b.with_purchase}` : ''}, ${b.cost_points} ${plural(b.cost_points, 'Punto', 'Puntos')}`}
              onPress={() => onOpen(b.business_id)}
              className="bg-card-light dark:bg-card-dark border border-line-light dark:border-line-dark"
              style={{ width: W, borderRadius: 20, overflow: 'hidden' }}
            >
              <View style={{ height: 104, backgroundColor: colors.purpleDeep, alignItems: 'center', justifyContent: 'center' }}>
                {photo ? (
                  <CachedImage source={{ uri: photo }} cachePolicy="memory-disk" transition={180} accessibilityIgnoresInvertColors contentFit="cover" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
                ) : (
                  <BusinessAvatar logoUrl={b.business.logo_url} category={b.business.category} size={60} featured={isFeatured(b.business)} />
                )}
                <View className="flex-row items-center rounded-full" style={{ position: 'absolute', left: 8, bottom: 8, gap: 5, paddingLeft: 4, paddingRight: 9, paddingVertical: 3, backgroundColor: 'rgba(15,8,30,0.82)' }}>
                  <Coin size={18} />
                  <Text maxFontSizeMultiplier={1.2} style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>{b.cost_points}</Text>
                </View>
                {off ? (
                  <View className="rounded-full" style={{ position: 'absolute', right: 8, bottom: 8, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: 'rgba(15,8,30,0.82)' }}>
                    <Text numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ color: colors.mint, fontSize: 11.5, fontWeight: '800' }}>{off}</Text>
                  </View>
                ) : null}
              </View>
              <View style={{ padding: 11 }}>
                <Text className="text-[14px] font-bold text-text-light dark:text-text-dark" numberOfLines={2} style={{ minHeight: 38 }}>{b.name}</Text>
                <Text className="text-[12.5px] text-muted-light dark:text-muted-dark" numberOfLines={1}>{b.business.name}{b.with_purchase ? ' · con tu compra' : ''}</Text>
              </View>
            </Press>
          );
        })}
      </ScrollView>
    </View>
  );
}
