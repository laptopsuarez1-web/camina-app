import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { colors } from '@/theme/tokens';
import type { NoticeAction, StepsNotice } from '@/lib/android-steps-setup';

// Aviso de pasos de Inicio (solo Android). Uno a la vez, con un botón principal que siempre responde: mientras el
// teléfono abre su ventana se ve «Un momento…» (antes el botón no mostraba nada y parecía roto).
export function AndroidStepsNotice({ notice, onAction }: { notice: StepsNotice; onAction: (a: NoticeAction) => Promise<unknown> }) {
  const [busy, setBusy] = useState(false);

  async function run(action: NoticeAction) {
    if (busy) return;
    setBusy(true);
    try {
      await onAction(action);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View className="mx-5 mt-4 rounded-2xl p-3.5" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
      <Text accessibilityRole="header" className="text-white font-bold text-[13.5px]">{notice.title}</Text>
      <Text className="text-auth-muted text-[12.5px] leading-[18px] mt-1">{notice.body}</Text>
      {notice.detail ? (
        <Text className="text-auth-muted text-[11px] leading-4 mt-1" selectable>Detalle: {notice.detail}</Text>
      ) : null}
      {notice.primary ? (
        <Press
          accessibilityRole="button"
          accessibilityState={{ busy }}
          disabled={busy}
          onPress={() => { void run(notice.primary!.action); }}
          className="mt-3 rounded-full py-2.5 items-center"
          style={{ backgroundColor: colors.mint, opacity: busy ? 0.75 : 1 }}
        >
          {busy ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <ActivityIndicator size="small" color="#1a0f3a" />
              <Text className="font-bold text-[13px]" style={{ color: '#1a0f3a' }}>Un momento…</Text>
            </View>
          ) : (
            <Text className="font-bold text-[13px]" style={{ color: '#1a0f3a' }}>{notice.primary.label}</Text>
          )}
        </Press>
      ) : null}
      {notice.secondary?.map((s) => (
        <Press key={s.action} accessibilityRole="button" disabled={busy} onPress={() => { void run(s.action); }} className="pt-3 items-center">
          <Text className="text-auth-muted text-[12.5px]">{s.label}</Text>
        </Press>
      ))}
    </View>
  );
}
