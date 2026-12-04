import { Modal, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { useNavBarPad } from '@/hooks/useNavBarPad';

export interface SheetAction {
  label: string;
  danger?: boolean;
  onPress: () => void;
}

// Menú que sube desde abajo (reemplaza al Alert, que en Android admite solo 3 botones).
export function ActionSheet({
  visible,
  title,
  actions,
  onClose,
}: {
  visible: boolean;
  title?: string;
  actions: SheetAction[];
  onClose: () => void;
}) {
  const navPad = useNavBarPad();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {/* Fondo y hoja no son accesibles: así el lector llega a cada acción por separado (Cancelar cierra). */}
      <Press accessible={false} feedback="none" className="flex-1 justify-end" style={{ backgroundColor: 'rgba(18,10,30,0.5)' }} onPress={onClose}>
        <Press accessible={false} feedback="none" className="bg-card-light dark:bg-card-dark rounded-t-[28px] px-5 pt-3 pb-9" style={{ paddingBottom: 36 + navPad }} onPress={() => {}}>
          <View className="w-9 h-1.5 rounded-full bg-line-light dark:bg-line-dark self-center mb-4" />
          {title ? <Text accessibilityRole="header" className="text-[13px] font-bold text-center text-muted-light dark:text-muted-dark mb-3">{title}</Text> : null}
          {actions.map((a) => (
            <Press
              key={a.label}
              accessibilityRole="button"
              onPress={() => {
                onClose();
                a.onPress();
              }}
              className="py-3.5 items-center border-t border-line-light dark:border-line-dark"
            >
              <Text
                className={a.danger ? 'text-danger-ink dark:text-danger-soft' : 'text-aqua-ink dark:text-aqua'}
                style={{ fontSize: 15, fontWeight: '600' }}
              >
                {a.label}
              </Text>
            </Press>
          ))}
          <Press accessibilityRole="button" onPress={onClose} className="py-3.5 items-center border-t border-line-light dark:border-line-dark">
            <Text className="text-[15px] text-muted-light dark:text-muted-dark">Cancelar</Text>
          </Press>
        </Press>
      </Press>
    </Modal>
  );
}
