import { useState } from 'react';
import { Alert, Linking, Platform, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { Spinner } from '@/components/ui/Spinner';
import { supabase } from '@/lib/supabase';

// Guarda la tarjeta de Camina en Apple Wallet. La función "wallet" prepara un enlace al pase; al abrirlo en Safari,
// el iPhone muestra "Agregar" y queda en la Wallet (con pasos, sellos y Puntos que se actualizan solos).
// Solo en iPhone: en Android va Google Wallet más adelante.
export function AddToWalletButton() {
  const [busy, setBusy] = useState(false);
  if (Platform.OS !== 'ios') return null;

  const add = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke('wallet', { body: { action: 'link' } });
      const url = (data as { url?: string } | null)?.url;
      if (error || !url) throw new Error('sin enlace');
      await Linking.openURL(url);
    } catch {
      Alert.alert('No se pudo agregar', 'Tu tarjeta en Wallet todavía no está disponible. Intenta de nuevo en un rato.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View>
      <Press
        accessibilityRole="button"
        accessibilityLabel="Agregar a Apple Wallet"
        onPress={add}
        disabled={busy}
        className="h-12 rounded-xl bg-black items-center justify-center flex-row border border-white/30"
        style={{ gap: 8 }}
      >
        {busy ? <Spinner /> : null}
        <Text className="text-white text-[15px] font-bold">Agregar a Apple Wallet</Text>
      </Press>
      <Text className="mt-2 text-center text-[12.5px] text-muted-light dark:text-muted-dark">
        Tus pasos, sellos y Puntos, siempre a la mano en tu iPhone.
      </Text>
    </View>
  );
}
