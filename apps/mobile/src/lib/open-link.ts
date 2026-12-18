import { Alert, Linking } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { supabase } from '@/lib/supabase';

// Cuenta el toque a un ícono de la ficha del local (sin datos personales; el panel lo muestra en Estadísticas).
// Nunca interrumpe ni retrasa la apertura del enlace.
export function trackLink(businessId: string, channel: 'whatsapp' | 'instagram' | 'facebook' | 'tiktok' | 'web' | 'catalog'): void {
  void Promise.resolve(supabase.rpc('log_business_link_click', { p_business_id: businessId, p_channel: channel })).catch(() => {});
}

// Abre un enlace (WhatsApp, redes, web). Si el teléfono no puede abrirlo (por ejemplo, no tiene WhatsApp instalado),
// no se queda callado ni manda el error a Sentry: avisa y deja copiar el dato. Antes, el toque fallaba sin decir nada.
export async function openLink(url: string, copiar?: { titulo?: string; texto: string }): Promise<void> {
  try {
    await Linking.openURL(url);
    return;
  } catch {
    // WhatsApp: si el link web no abre, se prueba el esquema de la app.
    const wa = /^https:\/\/wa\.me\/(\d+)/.exec(url);
    if (wa) {
      try {
        await Linking.openURL(`whatsapp://send?phone=${wa[1]}`);
        return;
      } catch {
        // se sigue al aviso
      }
    }
  }
  const dato = copiar?.texto ?? url;
  Alert.alert(copiar?.titulo ?? 'No pudimos abrir el enlace', `Copia esto y ábrelo desde tu teléfono:\n${dato}`, [
    { text: 'Copiar', onPress: () => { Clipboard.setStringAsync(dato).catch(() => {}); } },
    { text: 'Cerrar', style: 'cancel' },
  ]);
}

// WhatsApp de un comercio: si no abre, muestra el número para copiarlo.
export function openWhatsapp(url: string, phone: string): Promise<void> {
  const digits = phone.replace(/\D/g, '');
  return openLink(url, { titulo: 'No pudimos abrir WhatsApp', texto: digits.startsWith('591') ? `+${digits}` : phone.trim() });
}
