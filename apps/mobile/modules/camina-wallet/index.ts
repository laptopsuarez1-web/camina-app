import type { ComponentType } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { Platform } from 'react-native';
import { requireNativeView, requireOptionalNativeModule } from 'expo';

// Módulo propio de Camina (solo iPhone): agrega la tarjeta a Apple Wallet con la hoja nativa de Apple, sin abrir Safari.
// En Android, en la web o en una versión de la app instalada antes de este módulo no existe y vale null: quien lo usa
// tiene que tolerarlo (las actualizaciones por OTA llegan también a versiones viejas, que siguen con la página de Camina).
type CaminaWalletNative = {
  canAddPasses(): boolean;
  hasPass(passTypeIdentifier: string, serialNumber: string): boolean;
  openPass(passTypeIdentifier: string, serialNumber: string): Promise<boolean>;
  addPassFromUrl(url: string): Promise<'added' | 'cancelled'>;
};

export const CaminaWallet = Platform.OS === 'ios' ? requireOptionalNativeModule<CaminaWalletNative>('CaminaWallet') : null;

export type CaminaWalletButtonProps = {
  outline?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

// Botón oficial "Agregar a Apple Wallet" (lo dibuja iOS). Solo existe si el módulo está en la app instalada.
export const CaminaWalletButton: ComponentType<CaminaWalletButtonProps> | null = CaminaWallet
  ? requireNativeView<CaminaWalletButtonProps>('CaminaWallet')
  : null;
