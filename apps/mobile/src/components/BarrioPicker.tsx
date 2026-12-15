import { useState } from 'react';
import { Spinner } from '@/components/ui/Spinner';
import { View, Alert, Linking } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import * as Location from 'expo-location';
import { useColorScheme } from 'nativewind';
import { Search, Locate, X, Check } from '@/components/icons';
import { usePlaces } from '@/hooks/usePlaces';
import { colors } from '@/theme/tokens';
import { requestLocationPermission } from '@/lib/location-permission';

const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// Zona por búsqueda: se escribe y salen solo los que coinciden (nada de una lista enorme),
// o se usa la ubicación actual para que la app lo reconozca.
// `onDark`: sobre el degradé oscuro del alta (Tu perfil), con letras claras aunque la app esté en modo claro.
export function BarrioPicker({ city, zone, onChange, onDark }: { city: string; zone: string | null; onChange: (zone: string | null) => void; onDark?: boolean }) {
  const { data } = usePlaces();
  const dark = useColorScheme().colorScheme === 'dark' || !!onDark;
  const od = onDark
    ? { label: { color: colors.authMuted }, box: { backgroundColor: 'rgba(255,255,255,0.07)', borderColor: 'rgba(255,255,255,0.12)', borderRadius: 16 }, ink: { color: '#fff' }, line: { borderColor: 'rgba(255,255,255,0.16)' } }
    : null;
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const zones = (data?.zones ?? []).filter((z) => z.city === city).map((z) => z.name);
  const q = norm(query);
  const matches = q ? zones.filter((z) => norm(z).includes(q)).slice(0, 6) : [];

  async function useMyLocation() {
    setLocating(true);
    try {
      const perm = await requestLocationPermission();
      if (!perm.granted) {
        Alert.alert('Necesitamos tu ubicación', 'Activa el permiso de ubicación para Camina o busca tu zona escribiendo.', [
          { text: 'Ahora no', style: 'cancel' },
          { text: 'Abrir ajustes', onPress: () => Linking.openSettings() },
        ]);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const places = await Location.reverseGeocodeAsync(pos.coords);
      const words = places.flatMap((p) => [p.district, p.subregion, p.name, p.street, p.city]).filter(Boolean).map((w) => norm(String(w)));
      const found = zones.find((z) => z !== 'Otra zona de Tarija' && words.some((w) => w.includes(norm(z))));
      if (found) {
        onChange(found);
        setQuery('');
      } else {
        Alert.alert('No reconocimos tu zona', 'Escríbela en el buscador y elígela de la lista.');
      }
    } catch {
      Alert.alert('No pudimos ubicarte', 'Escribe tu zona en el buscador.');
    } finally {
      setLocating(false);
    }
  }

  const muted = onDark ? '#8A7DB3' : dark ? colors.dark.muted : colors.light.muted;
  return (
    <View>
      {!onDark && <Text className="text-muted-light dark:text-muted-dark text-[12px] mb-1.5">Zona</Text>}
      {zone && (
        <View className="flex-row items-center self-start rounded-full pl-3.5 pr-2 py-2 mb-2 bg-mint" style={{ gap: 8 }}>
          <Check size={13} color={colors.mintInk} />
          <Text style={{ color: colors.mintInk, fontWeight: '700', fontSize: 13 }}>{zone}</Text>
          <Press accessibilityRole="button" accessibilityLabel={`Quitar zona ${zone}`} onPress={() => onChange(null)} hitSlop={15}>
            <X size={14} color={colors.mintInk} />
          </Press>
        </View>
      )}
      <View className="flex-row items-center bg-bg-light dark:bg-bg-dark border border-line-light dark:border-line-dark rounded-xl px-3" style={[{ gap: 8 }, od?.box]}>
        <Search size={16} color={muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Escribe tu zona"
          placeholderTextColor={muted}
          autoCorrect={false}
          accessibilityLabel="Buscar zona"
          className="flex-1 py-3 text-[14px] text-text-light dark:text-text-dark"
          style={[{ minWidth: 0 }, onDark ? { color: '#fff', fontSize: 15, paddingVertical: 14 } : null]}
        />
      </View>
      {q.length > 0 && (
        <View className="flex-row flex-wrap mt-2">
          {matches.map((z) => (
            <Press
              key={z}
              accessibilityRole="button"
              onPress={() => { onChange(z); setQuery(''); }}
              className="rounded-full px-3.5 py-2 mr-2 mb-2 border border-line-light dark:border-line-dark"
              style={[{ minHeight: 40, justifyContent: 'center' }, od?.line]}
            >
              <Text className="text-text-light dark:text-text-dark text-[13px] font-medium" style={od?.ink}>{z}</Text>
            </Press>
          ))}
          {matches.length === 0 && <Text className="text-muted-light dark:text-muted-dark text-[12.5px]" style={od?.label}>No hay una zona con ese nombre.</Text>}
        </View>
      )}
      <Press accessibilityRole="button" accessibilityState={{ busy: locating }} onPress={useMyLocation} disabled={locating} className="flex-row items-center self-start mt-2 py-1.5" style={{ gap: 6 }}>
        {locating ? <Spinner size="small" color={colors.aquaDeep} /> : <Locate size={15} color={dark ? colors.mint : colors.aquaInk} />}
        <Text className="text-aqua-ink dark:text-mint text-[13px] font-semibold" style={onDark ? { color: colors.mint } : null}>Usar mi ubicación actual</Text>
      </Press>
    </View>
  );
}
