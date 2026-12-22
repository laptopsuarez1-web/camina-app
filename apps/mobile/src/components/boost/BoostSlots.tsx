// Pasos dobles en Eventos, y la ficha que se abre desde ahí y desde el banner de Inicio.
import { useState } from 'react';
import { Modal } from 'react-native';
import { useBoostPlaces, useOpenBoost, isBoostLive, todaysBoosts, type BoostPlace } from '@/hooks/useBoosts';
import { BoostEventCard } from './BoostCards';
import { BoostSheet } from './BoostSheet';

export function useBoostSheet() {
  const [open, setOpen] = useState<BoostPlace | null>(null);
  const modal = (
    <Modal visible={!!open} animationType="slide" onRequestClose={() => setOpen(null)}>
      {open ? <BoostSheet place={open} onClose={() => setOpen(null)} /> : null}
    </Modal>
  );
  return { setOpen, modal };
}

// En Eventos: los de hoy primero (arriba de la Ruta), los próximos después.
export function BoostEventSlot({ width, when }: { width: number; when: 'live' | 'soon' }) {
  const { data: places } = useBoostPlaces();
  const { data: session } = useOpenBoost();
  const { setOpen, modal } = useBoostSheet();
  const list = todaysBoosts(places ?? []).filter((p) => (when === 'live' ? isBoostLive(p) : !isBoostLive(p)));
  if (!list.length) return null;
  return (
    <>
      {list.map((p) => (
        <BoostEventCard key={p.id} place={p} session={session ?? null} width={width} onOpen={() => setOpen(p)} onStart={() => setOpen(p)} />
      ))}
      {modal}
    </>
  );
}
