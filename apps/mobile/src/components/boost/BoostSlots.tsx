// Pasos dobles en Eventos, y la ficha que se abre desde ahí y desde el banner de Inicio.
import { useState } from 'react';
import { Modal } from 'react-native';
import { useBoostPlaces, useOpenBoost, isBoostLive, todaysBoosts, type BoostPlace } from '@/hooks/useBoosts';
import { isSummerBoost, sessionAt } from '@/lib/summer';
import { colors } from '@/theme/tokens';
import { BoostEventCard } from './BoostCards';
import { BoostSheet } from './BoostSheet';

export function useBoostSheet() {
  // El lugar se guarda aparte de `visible`: la ficha sigue dibujada mientras baja al cerrarse (si no, baja una hoja vacía).
  const [place, setPlace] = useState<BoostPlace | null>(null);
  const [visible, setVisible] = useState(false);
  const close = () => setVisible(false);
  const modal = (
    <Modal visible={visible} backdropColor={colors.dark.bg} animationType="slide" onRequestClose={close}>
      {place ? <BoostSheet place={place} onClose={close} /> : null}
    </Modal>
  );
  const setOpen = (p: BoostPlace) => { setPlace(p); setVisible(true); };
  return { setOpen, modal };
}

// En Eventos: los de hoy primero (arriba de la Ruta), los próximos después. Las próximas fiestas Summer ya están en su tarjeta.
export function BoostEventSlot({ width, when }: { width: number; when: 'live' | 'soon' }) {
  const { data: places } = useBoostPlaces();
  const { data: session } = useOpenBoost();
  const { setOpen, modal } = useBoostSheet();
  const list = todaysBoosts(places ?? []).filter((p) => (when === 'live' ? isBoostLive(p) : !isBoostLive(p) && !isSummerBoost(p)));
  if (!list.length) return null;
  return (
    <>
      {list.map((p) => (
        <BoostEventCard key={p.id} place={p} session={sessionAt(p, session, places)} width={width} onOpen={() => setOpen(p)} onStart={() => setOpen(p)} />
      ))}
      {modal}
    </>
  );
}
