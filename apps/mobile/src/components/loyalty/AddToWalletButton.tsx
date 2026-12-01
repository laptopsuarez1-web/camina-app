import { useEffect, useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import * as Haptics from 'expo-haptics';
import { useColorScheme } from 'nativewind';
import Svg, { Rect } from 'react-native-svg';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { Spinner } from '@/components/ui/Spinner';
import { supabase } from '@/lib/supabase';
import { CaminaWallet, CaminaWalletButton } from '../../../modules/camina-wallet';

// Guarda la tarjeta de Camina en Apple Wallet. Solo en iPhone (en Android va Google Wallet más adelante).
//  - Con el módulo nativo (versiones de la app desde que se agregó): baja el pase y muestra la hoja de Apple "Agregar",
//    sin salir de Camina. Si ya está en la Wallet, el botón pasa a "Ver en Apple Wallet".
//  - Sin el módulo (versiones viejas, que reciben esto por OTA): abre la página de Camina (caminaapp.com/wallet/agregar)
//    dentro de la app; la página baja el pase y el iPhone muestra la misma hoja de Apple. Nunca se ve la dirección de Supabase.
const SITE = 'https://caminaapp.com';
const PASS_TYPE_ID = 'pass.bo.camina.app';
const SERIAL_KEY = 'camina_wallet_serial';

type WalletLink = { url?: string; pass?: string; serial?: string; token?: string; passTypeIdentifier?: string };

// La función vieja solo devolvía el .pkpass de Supabase (".../wallet/pass/<serie>?t=<clave>"): de ahí salen serie y clave.
function parseLink(data: WalletLink) {
  let serial = data.serial ?? '';
  let token = data.token ?? '';
  if ((!serial || !token) && data.url) {
    const m = data.url.match(/\/pass\/([0-9a-f-]{36})\?t=([0-9a-f]+)/i);
    if (m) {
      serial = m[1];
      token = m[2];
    }
  }
  const page = data.url?.startsWith(`${SITE}/`) ? data.url : serial && token ? `${SITE}/wallet/agregar?s=${serial}&t=${token}` : '';
  const pass = data.pass ?? (serial && token ? `${SITE}/wallet/pase/${serial}?t=${token}` : '');
  return { serial, page, pass, passType: data.passTypeIdentifier ?? PASS_TYPE_ID };
}

async function fetchLink() {
  const { data, error } = await supabase.functions.invoke('wallet', { body: { action: 'link' } });
  if (error || !data) throw new Error('sin enlace');
  const link = parseLink(data as WalletLink);
  if (!link.page || !link.pass) throw new Error('sin enlace');
  if (link.serial) AsyncStorage.setItem(SERIAL_KEY, link.serial).catch(() => {});
  return link;
}

export function AddToWalletButton() {
  const { colorScheme } = useColorScheme();
  const dark = colorScheme === 'dark';
  const [busy, setBusy] = useState(false);
  const [serial, setSerial] = useState<string | null>(null);
  const [inWallet, setInWallet] = useState(false);
  const native = CaminaWallet && CaminaWallet.canAddPasses() ? CaminaWallet : null;

  // Si ya la agregó antes, se ofrece abrirla en la Wallet en vez de agregarla otra vez.
  useEffect(() => {
    if (!native) return;
    AsyncStorage.getItem(SERIAL_KEY)
      .then((s) => {
        if (!s) return;
        setSerial(s);
        setInWallet(native.hasPass(PASS_TYPE_ID, s));
      })
      .catch(() => {});
  }, [native]);

  if (Platform.OS !== 'ios') return null;

  const fail = () =>
    Alert.alert('No se pudo agregar', 'No pudimos preparar tu tarjeta para Wallet. Revisa tu conexión e intenta de nuevo.');

  const add = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const link = await fetchLink();
      if (native) {
        const result = await native.addPassFromUrl(link.pass);
        if (result === 'added') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          setSerial(link.serial);
          setInWallet(true);
        }
      } else {
        await WebBrowser.openBrowserAsync(link.page, {
          presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
          dismissButtonStyle: 'done',
          controlsColor: '#62F0B6',
          toolbarColor: '#1C1030',
        });
      }
    } catch {
      fail();
    } finally {
      setBusy(false);
    }
  };

  const open = async () => {
    if (!native || !serial) return;
    const opened = await native.openPass(PASS_TYPE_ID, serial).catch(() => false);
    if (!opened) setInWallet(false);
  };

  return (
    <View>
      {inWallet ? (
        <Press
          accessibilityRole="button"
          accessibilityLabel="Ver en Apple Wallet"
          onPress={open}
          className="h-12 rounded-xl bg-black items-center justify-center flex-row border border-white/30"
          style={{ gap: 10 }}
        >
          <WalletGlyph />
          <Text className="text-white text-[15px] font-bold">Ver en Apple Wallet</Text>
        </Press>
      ) : native && CaminaWalletButton ? (
        <View style={{ height: 48, opacity: busy ? 0.6 : 1 }}>
          <CaminaWalletButton
            outline={dark}
            onPress={add}
            accessibilityLabel="Agregar a Apple Wallet"
            style={{ flex: 1 }}
          />
          {busy ? (
            <View pointerEvents="none" style={{ position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' }}>
              <Spinner />
            </View>
          ) : null}
        </View>
      ) : (
        <Press
          accessibilityRole="button"
          accessibilityLabel="Agregar a Apple Wallet"
          onPress={add}
          disabled={busy}
          className="h-12 rounded-xl bg-black items-center justify-center flex-row border border-white/30"
          style={{ gap: 10 }}
        >
          {busy ? <Spinner /> : <WalletGlyph />}
          <Text className="text-white text-[15px] font-bold">Agregar a Apple Wallet</Text>
        </Press>
      )}
      <Text className="mt-2 text-center text-[12.5px] text-muted-light dark:text-muted-dark">
        {inWallet ? 'Tu tarjeta ya está en Wallet y se actualiza sola.' : 'Tus pasos, sellos y Puntos, siempre a la mano en tu iPhone.'}
      </Text>
    </View>
  );
}

// Ícono de Wallet (tarjetas apiladas) para el botón sin módulo nativo.
function WalletGlyph() {
  return (
    <Svg width={22} height={18} viewBox="0 0 22 18">
      <Rect x={0.5} y={0.5} width={21} height={17} rx={3.5} fill="#1c1c1e" stroke="#fff" strokeOpacity={0.5} />
      <Rect x={2.5} y={2.5} width={17} height={3} rx={1} fill="#62F0B6" />
      <Rect x={2.5} y={5.5} width={17} height={3} rx={1} fill="#F6C945" />
      <Rect x={2.5} y={8.5} width={17} height={3} rx={1} fill="#8B4FD1" />
    </Svg>
  );
}
